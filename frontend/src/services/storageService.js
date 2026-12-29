import { BEADS_PER_MALA } from '../constants/mantras';
import { VALID_THEME_IDS } from '../constants/themes';
import { toLocalDateKey } from '../utils/dateUtils';
import { generateId } from '../utils/formatUtils';

export const STORAGE_VERSION = 1;
export const STORAGE_KEY = 'japamala_app_state_v1';

export const DEFAULT_SETTINGS = {
  displayName: 'Practitioner',
  defaultMantraId: 'om-namah-shivaya',
  customMantraName: '',
  dailyGoalReps: 108, // Default: 1 Mala
  theme: 'dark', // dark default
  soundEnabled: true,
  hapticsEnabled: true,
  particlesEnabled: true,
  showTransliteration: true,
  lastGoalCelebratedDate: null,
};

export function createEmptyActiveSession(settings = DEFAULT_SETTINGS) {
  const now = new Date().toISOString();
  return {
    id: generateId('sess'),
    startedAt: null, // Set when first bead is counted
    lastUpdatedAt: now,
    status: 'idle', // 'idle' | 'running' | 'paused' | 'completed_mala'
    currentBeadCount: 0, // 0..108
    completedMalas: 0, // integer count completed in this session
    totalRepetitions: 0, // completedMalas * 108 + (currentBeadCount unless completed_mala already counted)
    elapsedMs: 0, // accumulated active chanting milliseconds (excludes paused time)
    segmentStartedAt: null, // epoch ms when current unpaused segment started
    mantraId: settings.defaultMantraId || 'om-namah-shivaya',
    customMantraName: settings.customMantraName || '',
    notes: '',
  };
}

export function createDefaultState() {
  return {
    version: STORAGE_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    sessions: [],
    activeSession: createEmptyActiveSession(DEFAULT_SETTINGS),
  };
}

/**
 * Validates and normalizes a session record so corrupt imports or edits
 * can never break calculations or charts.
 */
export function normalizeSession(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const startedAt = raw.startedAt && !Number.isNaN(Date.parse(raw.startedAt))
    ? new Date(raw.startedAt).toISOString()
    : null;
  const endedAt = raw.endedAt && !Number.isNaN(Date.parse(raw.endedAt))
    ? new Date(raw.endedAt).toISOString()
    : startedAt || new Date().toISOString();

  if (!startedAt) return null;

  const totalRepetitions = Math.max(0, Math.floor(Number(raw.totalRepetitions) || 0));
  if (totalRepetitions <= 0) return null;

  const completedMalas =
    raw.completedMalas !== undefined
      ? Math.max(0, Math.floor(Number(raw.completedMalas) || 0))
      : Math.floor(totalRepetitions / BEADS_PER_MALA);

  const durationMs = Math.max(
    0,
    Math.floor(
      Number(raw.durationMs) ||
        Math.max(0, Date.parse(endedAt) - Date.parse(startedAt))
    )
  );

  const dateKey =
    typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)
      ? raw.dateKey
      : toLocalDateKey(startedAt);

  const validStatuses = new Set(['completed', 'partial']);
  const status = validStatuses.has(raw.status)
    ? raw.status
    : completedMalas > 0
      ? 'completed'
      : 'partial';

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('sess'),
    dateKey,
    startedAt,
    endedAt,
    totalRepetitions,
    completedMalas,
    durationMs,
    status,
    mantraId: typeof raw.mantraId === 'string' ? raw.mantraId : 'om-namah-shivaya',
    mantraName: typeof raw.mantraName === 'string' ? raw.mantraName : 'Om Namah Shivaya',
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 500) : '',
  };
}

export function normalizeSettings(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const goal = Math.max(1, Math.min(108000, Math.floor(Number(raw.dailyGoalReps) || 108)));
  return {
    displayName:
      typeof raw.displayName === 'string' && raw.displayName.trim()
        ? raw.displayName.trim().slice(0, 48)
        : DEFAULT_SETTINGS.displayName,
    defaultMantraId:
      typeof raw.defaultMantraId === 'string' ? raw.defaultMantraId : DEFAULT_SETTINGS.defaultMantraId,
    customMantraName:
      typeof raw.customMantraName === 'string' ? raw.customMantraName.slice(0, 80) : '',
    dailyGoalReps: goal,
    theme: VALID_THEME_IDS.has(raw.theme) ? raw.theme : 'dark',
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    hapticsEnabled:
      typeof raw.hapticsEnabled === 'boolean' ? raw.hapticsEnabled : DEFAULT_SETTINGS.hapticsEnabled,
    particlesEnabled:
      typeof raw.particlesEnabled === 'boolean' ? raw.particlesEnabled : DEFAULT_SETTINGS.particlesEnabled,
    showTransliteration:
      typeof raw.showTransliteration === 'boolean'
        ? raw.showTransliteration
        : DEFAULT_SETTINGS.showTransliteration,
    lastGoalCelebratedDate:
      typeof raw.lastGoalCelebratedDate === 'string' ? raw.lastGoalCelebratedDate : null,
  };
}

export function normalizeActiveSession(raw, settings) {
  if (!raw || typeof raw !== 'object') return createEmptyActiveSession(settings);

  const totalRepetitions = Math.max(0, Math.floor(Number(raw.totalRepetitions) || 0));
  const completedMalas = Math.max(0, Math.floor(Number(raw.completedMalas) || 0));
  const currentBeadCount = Math.max(
    0,
    Math.min(BEADS_PER_MALA, Math.floor(Number(raw.currentBeadCount) || 0))
  );
  const validStatuses = new Set(['idle', 'running', 'paused', 'completed_mala']);
  let status = validStatuses.has(raw.status) ? raw.status : 'idle';

  // If the user closed/refreshed while running, pause cleanly on reload so idle away time isn't counted
  let elapsedMs = Math.max(0, Math.floor(Number(raw.elapsedMs) || 0));
  let segmentStartedAt = null;
  if (status === 'running') {
    if (raw.lastUpdatedAt && raw.segmentStartedAt) {
      const lastMs = Date.parse(raw.lastUpdatedAt);
      const segMs = Number(raw.segmentStartedAt);
      if (!Number.isNaN(lastMs) && Number.isFinite(segMs) && lastMs > segMs) {
        elapsedMs += Math.min(lastMs - segMs, 1000 * 60 * 30);
      }
    }
    status = totalRepetitions > 0 ? 'paused' : 'idle';
  }

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : generateId('sess'),
    startedAt: raw.startedAt && !Number.isNaN(Date.parse(raw.startedAt)) ? raw.startedAt : null,
    lastUpdatedAt: raw.lastUpdatedAt || new Date().toISOString(),
    status,
    currentBeadCount,
    completedMalas,
    totalRepetitions,
    elapsedMs,
    segmentStartedAt,
    mantraId: typeof raw.mantraId === 'string' ? raw.mantraId : settings.defaultMantraId,
    customMantraName:
      typeof raw.customMantraName === 'string' ? raw.customMantraName : settings.customMantraName,
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 500) : '',
  };
}

/**
 * Deduplicates sessions by immutable ID and sorts newest-first.
 */
export function deduplicateAndSortSessions(sessions) {
  const map = new Map();
  for (const item of sessions) {
    const normalized = normalizeSession(item);
    if (normalized) {
      map.set(normalized.id, normalized);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)
  );
}

/**
 * Storage repository abstraction — swap implementations here when attaching
 * a REST or GraphQL backend later without rewriting UI components.
 */
export const storageService = {
  loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return createDefaultState();

      const settings = normalizeSettings(parsed.settings);
      const sessions = deduplicateAndSortSessions(Array.isArray(parsed.sessions) ? parsed.sessions : []);
      const activeSession = normalizeActiveSession(parsed.activeSession, settings);

      return {
        version: STORAGE_VERSION,
        settings,
        sessions,
        activeSession,
      };
    } catch (error) {
      console.error('Failed to load JapaMala state from LocalStorage:', error);
      return createDefaultState();
    }
  },

  saveState(state) {
    try {
      const payload = {
        version: STORAGE_VERSION,
        savedAt: new Date().toISOString(),
        settings: state.settings,
        sessions: state.sessions,
        activeSession: state.activeSession,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return { ok: true };
    } catch (error) {
      console.error('Failed to persist JapaMala state:', error);
      return { ok: false, error };
    }
  },

  parseBackupJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Backup file must contain a JSON object.');
    }
    const rawSessions = Array.isArray(parsed.sessions)
      ? parsed.sessions
      : Array.isArray(parsed)
        ? parsed
        : null;
    if (!rawSessions) {
      throw new Error('No sessions array found in this backup file.');
    }
    const sessions = deduplicateAndSortSessions(rawSessions);
    const settings = parsed.settings ? normalizeSettings(parsed.settings) : null;

    return {
      version: parsed.version || STORAGE_VERSION,
      exportedAt: parsed.exportedAt || parsed.savedAt || null,
      sessions,
      settings,
      totalRepetitions: sessions.reduce((sum, s) => sum + s.totalRepetitions, 0),
      totalMalas: sessions.reduce((sum, s) => sum + s.completedMalas, 0),
    };
  },

  clearAll() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      return { ok: true };
    } catch (error) {
      console.error('Failed to clear JapaMala storage:', error);
      return { ok: false, error };
    }
  },
};
