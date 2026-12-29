import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BEADS_PER_MALA, MANTRAS } from '../constants/mantras';
import { getThemeMeta } from '../constants/themes';
import { computeDashboardStats } from '../services/analyticsService';
import { apiClient } from '../services/apiClient';
import {
  createEmptyActiveSession,
  deduplicateAndSortSessions,
  normalizeActiveSession,
  normalizeSettings,
  storageService,
} from '../services/storageService';
import { audioEngine } from '../utils/audioEngine';
import { toLocalDateKey } from '../utils/dateUtils';
import { generateId } from '../utils/formatUtils';
import { haptics } from '../utils/haptics';
import { useAuth } from './AuthContext';

const PracticeContext = createContext(null);

function resolveMantraName(mantraId, customName) {
  if (mantraId === 'custom') {
    return customName?.trim() || 'Custom Mantra';
  }
  const found = MANTRAS.find((m) => m.id === mantraId);
  return found ? found.name : 'Om Namah Shivaya';
}

function getEffectiveElapsedMs(session, nowMs = Date.now()) {
  if (!session) return 0;
  let total = session.elapsedMs || 0;
  if (session.status === 'running' && session.segmentStartedAt) {
    total += Math.max(0, nowMs - session.segmentStartedAt);
  }
  return total;
}

export function PracticeProvider({ children }) {
  const { isAuthenticated, user, authStatus } = useAuth();

  // Initialize synchronously from LocalStorage for immediate zero-flash rendering
  const initialStateRef = useRef(null);
  if (initialStateRef.current === null) {
    initialStateRef.current = storageService.loadState();
  }

  const [settings, setSettings] = useState(initialStateRef.current.settings);
  const [sessions, setSessions] = useState(initialStateRef.current.sessions);
  const [activeSession, setActiveSession] = useState(initialStateRef.current.activeSession);
  const [liveElapsedMs, setLiveElapsedMs] = useState(() =>
    getEffectiveElapsedMs(initialStateRef.current.activeSession)
  );
  const [storageWarning, setStorageWarning] = useState(null);
  const [goalToast, setGoalToast] = useState(null);
  const [malaEventKey, setMalaEventKey] = useState(0);
  const [lastCountEvent, setLastCountEvent] = useState({ seq: 0, bead: 0 });
  const [statusNotice, setStatusNotice] = useState(null);

  // Cloud sync state
  const [syncState, setSyncState] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [pendingGuestSessionsCount, setPendingGuestSessionsCount] = useState(() =>
    initialStateRef.current.sessions.length
  );

  const lastCountAtRef = useRef(0);
  const settingsRef = useRef(settings);
  const sessionsRef = useRef(sessions);
  const activeSessionRef = useRef(activeSession);
  const loadedUserIdRef = useRef(null);
  const activeSyncTimerRef = useRef(null);
  const settingsSyncTimerRef = useRef(null);
  const shouldImportGuestOnNextSyncRef = useRef(false);

  settingsRef.current = settings;
  sessionsRef.current = sessions;
  activeSessionRef.current = activeSession;

  const showNotice = useCallback((message, tone = 'neutral') => {
    setStatusNotice({ id: Date.now(), message, tone });
  }, []);

  // Apply active multi-color theme attribute, dark/light Tailwind class, and theme-color meta cleanly
  useEffect(() => {
    const root = document.documentElement;
    const meta = getThemeMeta(settings.theme);
    root.setAttribute('data-theme', meta.id);
    if (meta.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', meta.metaColor);
    }
  }, [settings.theme]);

  // Persist guest state to LocalStorage ONLY when NOT signed in, so User A never leaks into guest/User B
  useEffect(() => {
    if (isAuthenticated || authStatus === 'checking') return;
    const res = storageService.saveState({ settings, sessions, activeSession });
    if (!res.ok) {
      setStorageWarning('Browser storage is full or unavailable. Export a JSON backup to protect your records.');
    } else {
      setStorageWarning((prev) => (prev ? null : prev));
    }
    setPendingGuestSessionsCount(sessions.length);
  }, [settings, sessions, activeSession, isAuthenticated, authStatus]);

  // Helper to push active mala state snapshot to backend
  const pushActiveStateToCloud = useCallback(
    async (snapshot, immediate = false) => {
      if (!isAuthenticated) return;
      if (activeSyncTimerRef.current) {
        window.clearTimeout(activeSyncTimerRef.current);
        activeSyncTimerRef.current = null;
      }

      const execute = async () => {
        try {
          setSyncState('syncing');
          const safeElapsed = getEffectiveElapsedMs(snapshot);
          await apiClient.saveActiveSession({
            ...snapshot,
            elapsedMs: safeElapsed,
          });
          setSyncState('synced');
          setLastSyncedAt(new Date().toISOString());
        } catch {
          setSyncState('error');
        }
      };

      if (immediate) {
        await execute();
      } else {
        activeSyncTimerRef.current = window.setTimeout(execute, 850);
      }
    },
    [isAuthenticated]
  );

  // Helper to push settings to backend
  const pushSettingsToCloud = useCallback(
    (nextSettings) => {
      if (!isAuthenticated) return;
      if (settingsSyncTimerRef.current) {
        window.clearTimeout(settingsSyncTimerRef.current);
      }
      settingsSyncTimerRef.current = window.setTimeout(async () => {
        try {
          setSyncState('syncing');
          await apiClient.saveSettings(nextSettings);
          setSyncState('synced');
          setLastSyncedAt(new Date().toISOString());
        } catch {
          setSyncState('error');
        }
      }, 450);
    },
    [isAuthenticated]
  );

  // Load authenticated user's cloud practice state when signing in or refreshing page
  const syncFromCloud = useCallback(
    async ({ mergeGuest = false } = {}) => {
      if (!isAuthenticated) return;
      setSyncState('syncing');
      try {
        const guestState = storageService.loadState();
        const localGuestSessions = guestState.sessions || [];
        let remote = await apiClient.getPracticeState();

        // Optional one-time import of guest sessions into authenticated account
        if (mergeGuest && localGuestSessions.length > 0) {
          const mergedSessions = await apiClient.bulkUpsertSessions(localGuestSessions);
          remote = { ...remote, sessions: mergedSessions };
          // Clear imported guest sessions after confirmed cloud save so they don't re-prompt
          storageService.saveState({
            ...guestState,
            sessions: [],
          });
          setPendingGuestSessionsCount(0);
          showNotice(`Synced ${localGuestSessions.length} local sessions to your account`, 'success');
        } else {
          setPendingGuestSessionsCount(localGuestSessions.length);
        }

        const nextSettings = normalizeSettings(remote.settings || {});
        const nextSessions = deduplicateAndSortSessions(remote.sessions || []);
        const nextActive = normalizeActiveSession(remote.activeSession, nextSettings);

        setSettings(nextSettings);
        setSessions(nextSessions);
        setActiveSession(nextActive);
        activeSessionRef.current = nextActive;
        setLiveElapsedMs(getEffectiveElapsedMs(nextActive));
        setSyncState('synced');
        setLastSyncedAt(remote.syncedAt || new Date().toISOString());
      } catch {
        setSyncState('error');
        showNotice('Could not sync account data from server');
      }
    },
    [isAuthenticated, showNotice]
  );

  // React to sign-in / sign-out transitions cleanly
  useEffect(() => {
    if (authStatus === 'checking') return;

    if (isAuthenticated && user?.id) {
      if (loadedUserIdRef.current !== user.id) {
        loadedUserIdRef.current = user.id;
        const mergeGuest = shouldImportGuestOnNextSyncRef.current;
        shouldImportGuestOnNextSyncRef.current = false;
        syncFromCloud({ mergeGuest });
      }
    } else if (!isAuthenticated && loadedUserIdRef.current !== null) {
      // User logged out — restore clean guest local workspace so next user never sees prior user's data
      loadedUserIdRef.current = null;
      if (activeSyncTimerRef.current) window.clearTimeout(activeSyncTimerRef.current);
      if (settingsSyncTimerRef.current) window.clearTimeout(settingsSyncTimerRef.current);
      const guest = storageService.loadState();
      setSettings(guest.settings);
      setSessions(guest.sessions);
      setActiveSession(guest.activeSession);
      activeSessionRef.current = guest.activeSession;
      setLiveElapsedMs(getEffectiveElapsedMs(guest.activeSession));
      setSyncState('local');
      setLastSyncedAt(null);
      setPendingGuestSessionsCount(guest.sessions.length);
    } else {
      setSyncState('local');
    }
  }, [authStatus, isAuthenticated, user?.id, syncFromCloud]);

  const requestGuestImportOnSignIn = useCallback((shouldImport) => {
    shouldImportGuestOnNextSyncRef.current = Boolean(shouldImport);
  }, []);

  // Live timer ticker while chanting is actively running
  useEffect(() => {
    setLiveElapsedMs(getEffectiveElapsedMs(activeSession));
    if (activeSession.status !== 'running') return undefined;

    const timer = window.setInterval(() => {
      setLiveElapsedMs(getEffectiveElapsedMs(activeSessionRef.current));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeSession.status, activeSession.elapsedMs, activeSession.segmentStartedAt, activeSession.id]);

  // Periodic checkpoint auto-save while running
  useEffect(() => {
    if (activeSession.status !== 'running') return undefined;
    const saver = window.setInterval(() => {
      const snap = {
        ...activeSessionRef.current,
        lastUpdatedAt: new Date().toISOString(),
      };
      if (!isAuthenticated) {
        storageService.saveState({
          settings: settingsRef.current,
          sessions: sessionsRef.current,
          activeSession: snap,
        });
      }
    }, 5000);
    return () => window.clearInterval(saver);
  }, [activeSession.status, isAuthenticated]);

  useEffect(() => {
    if (!statusNotice) return undefined;
    const t = window.setTimeout(() => setStatusNotice(null), 3400);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  useEffect(() => {
    if (!goalToast) return undefined;
    const t = window.setTimeout(() => setGoalToast(null), 5800);
    return () => window.clearTimeout(t);
  }, [goalToast]);

  const incrementBead = useCallback(() => {
    const nowMs = Date.now();
    if (nowMs - lastCountAtRef.current < 70) return false;
    lastCountAtRef.current = nowMs;

    const current = activeSessionRef.current;
    if (current.status === 'completed_mala') return false;

    const nowIso = new Date(nowMs).toISOString();
    const nextBead = current.currentBeadCount + 1;
    const isMalaComplete = nextBead >= BEADS_PER_MALA;
    const baseElapsed = getEffectiveElapsedMs(current, nowMs);
    const nextTotalReps = current.totalRepetitions + 1;
    const nextCompletedMalas = isMalaComplete
      ? current.completedMalas + 1
      : current.completedMalas;

    const updated = {
      ...current,
      startedAt: current.startedAt || nowIso,
      lastUpdatedAt: nowIso,
      status: isMalaComplete ? 'completed_mala' : 'running',
      currentBeadCount: Math.min(BEADS_PER_MALA, nextBead),
      completedMalas: nextCompletedMalas,
      totalRepetitions: nextTotalReps,
      elapsedMs: isMalaComplete ? baseElapsed : current.elapsedMs,
      segmentStartedAt: isMalaComplete
        ? null
        : current.status === 'running' && current.segmentStartedAt
          ? current.segmentStartedAt
          : nowMs,
    };

    activeSessionRef.current = updated;
    setActiveSession(updated);
    if (isMalaComplete) {
      setLiveElapsedMs(baseElapsed);
      setMalaEventKey((k) => k + 1);
    }

    setLastCountEvent((prev) => ({ seq: prev.seq + 1, bead: updated.currentBeadCount }));
    pushActiveStateToCloud(updated, isMalaComplete);

    const currentSettings = settingsRef.current;
    if (isMalaComplete) {
      if (currentSettings.soundEnabled) audioEngine.playMalaComplete();
      haptics.malaComplete(currentSettings.hapticsEnabled);
    } else {
      if (currentSettings.soundEnabled) audioEngine.playBeadClick(updated.currentBeadCount);
      haptics.bead(currentSettings.hapticsEnabled);
    }

    const todayKey = toLocalDateKey(nowMs);
    const savedTodayReps = sessionsRef.current
      .filter((s) => s.dateKey === todayKey && s.id !== updated.id)
      .reduce((sum, s) => sum + s.totalRepetitions, 0);
    const newTodayTotal = savedTodayReps + updated.totalRepetitions;

    if (
      newTodayTotal >= currentSettings.dailyGoalReps &&
      currentSettings.lastGoalCelebratedDate !== todayKey
    ) {
      const nextSettings = {
        ...currentSettings,
        lastGoalCelebratedDate: todayKey,
      };
      setSettings(nextSettings);
      pushSettingsToCloud(nextSettings);
      setGoalToast({
        id: nowMs,
        goalReps: currentSettings.dailyGoalReps,
        totalToday: newTodayTotal,
      });
      if (currentSettings.soundEnabled && !isMalaComplete) {
        audioEngine.playGoalComplete();
      }
      if (!isMalaComplete) {
        haptics.goalComplete(currentSettings.hapticsEnabled);
      }
    }

    return true;
  }, [pushActiveStateToCloud, pushSettingsToCloud]);

  const undoBead = useCallback(() => {
    const current = activeSessionRef.current;
    if (current.currentBeadCount <= 0 && current.totalRepetitions <= 0) return false;
    if (current.currentBeadCount <= 0) {
      showNotice('Start another mala or finish session to preserve completed malas');
      return false;
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const wasComplete =
      current.status === 'completed_mala' || current.currentBeadCount === BEADS_PER_MALA;
    const nextBead = current.currentBeadCount - 1;
    const nextTotal = Math.max(0, current.totalRepetitions - 1);
    const nextMalas = wasComplete ? Math.max(0, current.completedMalas - 1) : current.completedMalas;

    const updated = {
      ...current,
      lastUpdatedAt: nowIso,
      currentBeadCount: nextBead,
      totalRepetitions: nextTotal,
      completedMalas: nextMalas,
      status: nextTotal === 0 ? 'idle' : wasComplete ? 'paused' : current.status,
      startedAt: nextTotal === 0 ? null : current.startedAt,
      elapsedMs: nextTotal === 0 ? 0 : current.elapsedMs,
      segmentStartedAt: nextTotal === 0 || wasComplete ? null : current.segmentStartedAt,
    };

    activeSessionRef.current = updated;
    setActiveSession(updated);
    if (nextTotal === 0) setLiveElapsedMs(0);
    pushActiveStateToCloud(updated, false);
    haptics.undo(settingsRef.current.hapticsEnabled);
    return true;
  }, [showNotice, pushActiveStateToCloud]);

  const togglePause = useCallback(() => {
    const current = activeSessionRef.current;
    if (current.status === 'idle' || current.status === 'completed_mala') return;

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (current.status === 'running') {
      const accumulated = getEffectiveElapsedMs(current, nowMs);
      const updated = {
        ...current,
        status: 'paused',
        elapsedMs: accumulated,
        segmentStartedAt: null,
        lastUpdatedAt: nowIso,
      };
      activeSessionRef.current = updated;
      setActiveSession(updated);
      setLiveElapsedMs(accumulated);
      pushActiveStateToCloud(updated, true);
    } else if (current.status === 'paused') {
      const updated = {
        ...current,
        status: 'running',
        segmentStartedAt: nowMs,
        lastUpdatedAt: nowIso,
      };
      activeSessionRef.current = updated;
      setActiveSession(updated);
    }
  }, [pushActiveStateToCloud]);

  const resetCurrentMala = useCallback(() => {
    const current = activeSessionRef.current;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (current.completedMalas === 0) {
      const fresh = {
        ...createEmptyActiveSession(settingsRef.current),
        mantraId: current.mantraId,
        customMantraName: current.customMantraName,
      };
      activeSessionRef.current = fresh;
      setActiveSession(fresh);
      setLiveElapsedMs(0);
      pushActiveStateToCloud(fresh, true);
      showNotice('Counter reset to 0 / 108');
      return;
    }

    const wasComplete =
      current.status === 'completed_mala' || current.currentBeadCount === BEADS_PER_MALA;
    const remainingTotal = current.completedMalas * BEADS_PER_MALA;
    const updated = {
      ...current,
      status: 'paused',
      currentBeadCount: 0,
      totalRepetitions: wasComplete ? current.totalRepetitions : remainingTotal,
      elapsedMs: getEffectiveElapsedMs(current, nowMs),
      segmentStartedAt: null,
      lastUpdatedAt: nowIso,
    };
    activeSessionRef.current = updated;
    setActiveSession(updated);
    pushActiveStateToCloud(updated, true);
    showNotice('Current mala reset; completed malas preserved');
  }, [showNotice, pushActiveStateToCloud]);

  const startAnotherMala = useCallback(() => {
    const current = activeSessionRef.current;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const updated = {
      ...current,
      status: 'running',
      currentBeadCount: 0,
      segmentStartedAt: nowMs,
      lastUpdatedAt: nowIso,
    };
    activeSessionRef.current = updated;
    setActiveSession(updated);
    pushActiveStateToCloud(updated, true);
    showNotice(`Beginning Mala ${current.completedMalas + 1}`);
  }, [showNotice, pushActiveStateToCloud]);

  const finishSession = useCallback(
    (optionalNotes = '') => {
      const current = activeSessionRef.current;
      const currentSettings = settingsRef.current;

      if (current.totalRepetitions <= 0 || !current.startedAt) {
        const fresh = createEmptyActiveSession(currentSettings);
        activeSessionRef.current = fresh;
        setActiveSession(fresh);
        setLiveElapsedMs(0);
        pushActiveStateToCloud(fresh, true);
        return null;
      }

      const nowMs = Date.now();
      const endedAt = new Date(nowMs).toISOString();
      const durationMs = getEffectiveElapsedMs(current, nowMs);
      const record = {
        id: current.id || generateId('sess'),
        dateKey: toLocalDateKey(current.startedAt),
        startedAt: current.startedAt,
        endedAt,
        totalRepetitions: current.totalRepetitions,
        completedMalas: current.completedMalas,
        durationMs: Math.max(durationMs, 1000),
        status: current.completedMalas > 0 ? 'completed' : 'partial',
        mantraId: current.mantraId,
        mantraName: resolveMantraName(current.mantraId, current.customMantraName),
        notes: (optionalNotes || current.notes || '').trim().slice(0, 500),
      };

      setSessions((prev) => deduplicateAndSortSessions([record, ...prev]));

      const fresh = {
        ...createEmptyActiveSession(currentSettings),
        mantraId: current.mantraId,
        customMantraName: current.customMantraName,
      };
      activeSessionRef.current = fresh;
      setActiveSession(fresh);
      setLiveElapsedMs(0);

      if (isAuthenticated) {
        setSyncState('syncing');
        Promise.all([
          apiClient.upsertSession(record),
          apiClient.saveActiveSession(fresh),
        ])
          .then(() => {
            setSyncState('synced');
            setLastSyncedAt(new Date().toISOString());
          })
          .catch(() => {
            setSyncState('error');
            showNotice('Saved on screen, but failed to reach server. Click Sync to retry.');
          });
      }

      showNotice(
        `Session saved — ${record.totalRepetitions} repetitions`,
        'success'
      );
      return record;
    },
    [showNotice, isAuthenticated, pushActiveStateToCloud]
  );

  const setSessionMantra = useCallback(
    (mantraId, customMantraName = '') => {
      setActiveSession((prev) => {
        const next = {
          ...prev,
          mantraId,
          customMantraName,
          lastUpdatedAt: new Date().toISOString(),
        };
        activeSessionRef.current = next;
        pushActiveStateToCloud(next, false);
        return next;
      });
    },
    [pushActiveStateToCloud]
  );

  const deleteSession = useCallback(
    (sessionId) => {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (isAuthenticated) {
        setSyncState('syncing');
        apiClient
          .deleteSession(sessionId)
          .then(() => {
            setSyncState('synced');
            setLastSyncedAt(new Date().toISOString());
          })
          .catch(() => setSyncState('error'));
      }
      showNotice('Session deleted from history');
    },
    [showNotice, isAuthenticated]
  );

  const updateSessionNotes = useCallback(
    (sessionId, notes) => {
      const cleaned = notes.trim().slice(0, 500);
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, notes: cleaned } : s))
      );
      if (isAuthenticated) {
        setSyncState('syncing');
        apiClient
          .updateSessionNotes(sessionId, cleaned)
          .then(() => {
            setSyncState('synced');
            setLastSyncedAt(new Date().toISOString());
          })
          .catch(() => setSyncState('error'));
      }
      showNotice('Session note updated', 'success');
    },
    [showNotice, isAuthenticated]
  );

  const updateSettings = useCallback(
    (patch) => {
      setSettings((prev) => {
        const next = normalizeSettings({ ...prev, ...patch });
        pushSettingsToCloud(next);
        return next;
      });
    },
    [pushSettingsToCloud]
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next = {
        ...prev,
        theme: prev.theme === 'dark' ? 'light' : 'dark',
      };
      pushSettingsToCloud(next);
      return next;
    });
  }, [pushSettingsToCloud]);

  const restoreBackup = useCallback(
    (backup, mode = 'merge') => {
      if (mode === 'replace') {
        const nextSessions = deduplicateAndSortSessions(backup.sessions);
        setSessions(nextSessions);
        if (backup.settings) {
          const nextSettings = normalizeSettings(backup.settings);
          setSettings(nextSettings);
          pushSettingsToCloud(nextSettings);
        }
        if (isAuthenticated) {
          setSyncState('syncing');
          apiClient
            .clearAllPractice()
            .then(() => apiClient.bulkUpsertSessions(nextSessions))
            .then(() => {
              setSyncState('synced');
              setLastSyncedAt(new Date().toISOString());
            })
            .catch(() => setSyncState('error'));
        }
        showNotice(`Restored ${nextSessions.length} sessions`, 'success');
      } else {
        setSessions((prev) => {
          const merged = deduplicateAndSortSessions([...prev, ...backup.sessions]);
          if (isAuthenticated) {
            setSyncState('syncing');
            apiClient
              .bulkUpsertSessions(backup.sessions)
              .then(() => {
                setSyncState('synced');
                setLastSyncedAt(new Date().toISOString());
              })
              .catch(() => setSyncState('error'));
          }
          return merged;
        });
        showNotice(`Merged ${backup.sessions.length} backup sessions`, 'success');
      }
    },
    [showNotice, isAuthenticated, pushSettingsToCloud]
  );

  const clearAllData = useCallback(() => {
    if (isAuthenticated) {
      setSyncState('syncing');
      apiClient
        .clearAllPractice()
        .then(() => {
          setSyncState('synced');
          setLastSyncedAt(new Date().toISOString());
        })
        .catch(() => setSyncState('error'));
    } else {
      storageService.clearAll();
    }
    const freshSettings = normalizeSettings({
      displayName: user?.name || 'Practitioner',
    });
    const freshSession = createEmptyActiveSession(freshSettings);
    setSettings(freshSettings);
    setSessions([]);
    setActiveSession(freshSession);
    activeSessionRef.current = freshSession;
    setLiveElapsedMs(0);
    setGoalToast(null);
    showNotice('All saved chanting data cleared');
  }, [showNotice, isAuthenticated, user?.name]);

  const dashboardStats = useMemo(
    () =>
      computeDashboardStats(
        sessions,
        activeSession,
        settings.dailyGoalReps,
        liveElapsedMs
      ),
    [sessions, activeSession, settings.dailyGoalReps, liveElapsedMs]
  );

  const activeMantra = useMemo(() => {
    const found = MANTRAS.find((m) => m.id === activeSession.mantraId) || MANTRAS[0];
    return {
      ...found,
      displayName:
        activeSession.mantraId === 'custom'
          ? activeSession.customMantraName?.trim() || 'Custom Mantra'
          : found.name,
    };
  }, [activeSession.mantraId, activeSession.customMantraName]);

  const value = useMemo(
    () => ({
      settings,
      sessions,
      activeSession,
      activeMantra,
      liveElapsedMs,
      dashboardStats,
      malaEventKey,
      lastCountEvent,
      goalToast,
      statusNotice,
      storageWarning,
      syncState,
      lastSyncedAt,
      pendingGuestSessionsCount,
      requestGuestImportOnSignIn,
      syncFromCloud,
      dismissGoalToast: () => setGoalToast(null),
      dismissNotice: () => setStatusNotice(null),
      incrementBead,
      undoBead,
      togglePause,
      resetCurrentMala,
      startAnotherMala,
      finishSession,
      setSessionMantra,
      deleteSession,
      updateSessionNotes,
      updateSettings,
      toggleTheme,
      restoreBackup,
      clearAllData,
    }),
    [
      settings,
      sessions,
      activeSession,
      activeMantra,
      liveElapsedMs,
      dashboardStats,
      malaEventKey,
      lastCountEvent,
      goalToast,
      statusNotice,
      storageWarning,
      syncState,
      lastSyncedAt,
      pendingGuestSessionsCount,
      requestGuestImportOnSignIn,
      syncFromCloud,
      incrementBead,
      undoBead,
      togglePause,
      resetCurrentMala,
      startAnotherMala,
      finishSession,
      setSessionMantra,
      deleteSession,
      updateSessionNotes,
      updateSettings,
      toggleTheme,
      restoreBackup,
      clearAllData,
    ]
  );

  return <PracticeContext.Provider value={value}>{children}</PracticeContext.Provider>;
}

export function usePractice() {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error('usePractice must be used inside PracticeProvider');
  }
  return ctx;
}
