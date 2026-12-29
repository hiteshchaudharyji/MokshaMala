package com.example.login.service;

import com.example.login.dto.PracticeDtos.*;
import com.example.login.entity.ActiveMalaState;
import com.example.login.entity.JapaSession;
import com.example.login.entity.UserAccount;
import com.example.login.entity.UserSettings;
import com.example.login.exception.ApiException;
import com.example.login.repository.ActiveMalaStateRepository;
import com.example.login.repository.JapaSessionRepository;
import com.example.login.repository.UserAccountRepository;
import com.example.login.repository.UserSettingsRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PracticeService {

    private final UserSettingsRepository settingsRepo;
    private final JapaSessionRepository sessionRepo;
    private final ActiveMalaStateRepository activeRepo;
    private final UserAccountRepository userRepo;

    public PracticeService(
            UserSettingsRepository settingsRepo,
            JapaSessionRepository sessionRepo,
            ActiveMalaStateRepository activeRepo,
            UserAccountRepository userRepo) {
        this.settingsRepo = settingsRepo;
        this.sessionRepo = sessionRepo;
        this.activeRepo = activeRepo;
        this.userRepo = userRepo;
    }

    @Transactional(readOnly = true)
    public PracticeStateDto getPracticeState(UserAccount user) {
        Long userId = user.getId();

        UserSettings settings = settingsRepo.findById(userId)
                .orElseGet(() -> defaultSettingsEntity(user));

        List<SessionDto> sessions = sessionRepo.findByUserIdOrderByStartedAtDesc(userId)
                .stream()
                .map(PracticeService::toSessionDto)
                .toList();

        ActiveSessionDto activeSession = activeRepo.findById(userId)
                .map(PracticeService::toActiveDto)
                .orElseGet(() -> defaultActiveDto(settings.getDefaultMantraId(), settings.getCustomMantraName()));

        return new PracticeStateDto(
            toSettingsDto(settings),
            sessions,
            activeSession,
            Instant.now().toString()
        );
    }

    @Transactional
    public SettingsDto updateSettings(UserAccount user, SettingsDto dto) {
        UserSettings s = settingsRepo.findById(user.getId())
                .orElseGet(() -> defaultSettingsEntity(user));

        if (dto.displayName() != null && !dto.displayName().isBlank()) {
            String name = trimMax(dto.displayName(), 80);
            s.setDisplayName(name);
            user.setName(name);
            userRepo.save(user);
        }
        if (dto.defaultMantraId() != null && !dto.defaultMantraId().isBlank()) {
            s.setDefaultMantraId(trimMax(dto.defaultMantraId(), 80));
        }
        if (dto.customMantraName() != null) {
            s.setCustomMantraName(trimMax(dto.customMantraName(), 120));
        }
        if (dto.dailyGoalReps() != null) {
            s.setDailyGoalReps(Math.max(1, Math.min(108_000, dto.dailyGoalReps())));
        }
        if (dto.theme() != null) {
            String normalizedTheme = dto.theme().trim().toLowerCase();
            if (List.of("dark", "light", "midnight", "forest", "saffron", "twilight", "yellow", "pink", "darkblue").contains(normalizedTheme)) {
                s.setTheme(normalizedTheme);
            } else {
                s.setTheme("dark");
            }
        }
        if (dto.soundEnabled() != null) s.setSoundEnabled(dto.soundEnabled());
        if (dto.hapticsEnabled() != null) s.setHapticsEnabled(dto.hapticsEnabled());
        if (dto.particlesEnabled() != null) s.setParticlesEnabled(dto.particlesEnabled());
        if (dto.showTransliteration() != null) s.setShowTransliteration(dto.showTransliteration());
        if (dto.lastGoalCelebratedDate() != null) {
            s.setLastGoalCelebratedDate(trimMax(dto.lastGoalCelebratedDate(), 10));
        }

        return toSettingsDto(settingsRepo.save(s));
    }

    @Transactional
    public ActiveSessionDto saveActiveState(UserAccount user, ActiveSessionDto dto) {
        ActiveMalaState state = activeRepo.findById(user.getId()).orElseGet(() -> {
            ActiveMalaState fresh = new ActiveMalaState();
            fresh.setUserId(user.getId());
            return fresh;
        });

        String sessionId = (dto.id() != null && !dto.id().isBlank())
                ? trimMax(dto.id(), 80)
                : "sess_" + UUID.randomUUID();
        state.setSessionId(sessionId);
        state.setStartedAt(dto.startedAt() != null ? trimMax(dto.startedAt(), 40) : null);
        state.setLastUpdatedAt(
            dto.lastUpdatedAt() != null && !dto.lastUpdatedAt().isBlank()
                ? trimMax(dto.lastUpdatedAt(), 40)
                : Instant.now().toString()
        );

        String st = dto.status() == null ? "idle" : dto.status();
        if (!List.of("idle", "running", "paused", "completed_mala").contains(st)) {
            st = "idle";
        }
        // Store "running" as "paused" on server snapshot so another browser resumes accurately without inflating elapsed time
        if ("running".equals(st)) {
            st = "paused";
        }
        state.setStatus(st);
        state.setCurrentBeadCount(Math.max(0, Math.min(108, dto.currentBeadCount() != null ? dto.currentBeadCount() : 0)));
        state.setCompletedMalas(Math.max(0, dto.completedMalas() != null ? dto.completedMalas() : 0));
        state.setTotalRepetitions(Math.max(0, dto.totalRepetitions() != null ? dto.totalRepetitions() : 0));
        state.setElapsedMs(Math.max(0L, dto.elapsedMs() != null ? dto.elapsedMs() : 0L));
        state.setMantraId(dto.mantraId() != null ? trimMax(dto.mantraId(), 80) : "om-namah-shivaya");
        state.setCustomMantraName(dto.customMantraName() != null ? trimMax(dto.customMantraName(), 120) : "");
        state.setNotes(dto.notes() != null ? trimMax(dto.notes(), 500) : "");

        return toActiveDto(activeRepo.save(state));
    }

    @Transactional
    public SessionDto upsertSession(UserAccount user, SessionDto dto) {
        if (dto == null || dto.totalRepetitions() == null || dto.totalRepetitions() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Session repetitions must be greater than zero.");
        }
        JapaSession entity = toSessionEntity(user.getId(), dto);
        if (entity == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid session data.");
        }
        return toSessionDto(sessionRepo.save(entity));
    }

    @Transactional
    public List<SessionDto> bulkUpsertSessions(UserAccount user, List<SessionDto> incoming) {
        if (incoming != null) {
            for (SessionDto dto : incoming) {
                JapaSession entity = toSessionEntity(user.getId(), dto);
                if (entity != null) {
                    sessionRepo.save(entity);
                }
            }
        }
        return sessionRepo.findByUserIdOrderByStartedAtDesc(user.getId())
                .stream()
                .map(PracticeService::toSessionDto)
                .toList();
    }

    @Transactional
    public SessionDto updateNotes(UserAccount user, String sessionId, String notes) {
        JapaSession session = sessionRepo.findByIdAndUserId(sessionId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found."));
        session.setNotes(notes == null ? "" : trimMax(notes, 500));
        return toSessionDto(sessionRepo.save(session));
    }

    @Transactional
    public void deleteSession(UserAccount user, String sessionId) {
        Optional<JapaSession> found = sessionRepo.findByIdAndUserId(sessionId, user.getId());
        if (found.isPresent()) {
            sessionRepo.delete(found.get());
        }
    }

    @Transactional
    public void clearPracticeData(UserAccount user) {
        sessionRepo.deleteByUserId(user.getId());
        activeRepo.deleteById(user.getId());
        settingsRepo.findById(user.getId()).ifPresent(s -> {
            s.setDailyGoalReps(108);
            s.setLastGoalCelebratedDate(null);
            settingsRepo.save(s);
        });
    }

    private JapaSession toSessionEntity(Long userId, SessionDto dto) {
        if (dto == null || dto.totalRepetitions() == null || dto.totalRepetitions() <= 0) {
            return null;
        }
        String id = (dto.id() != null && !dto.id().isBlank())
                ? trimMax(dto.id(), 80)
                : "sess_" + UUID.randomUUID();

        // Protect against overwriting another user's session ID
        Optional<JapaSession> existing = sessionRepo.findById(id);
        if (existing.isPresent() && !existing.get().getUserId().equals(userId)) {
            id = "sess_" + userId + "_" + UUID.randomUUID().toString().substring(0, 12);
        }

        JapaSession entity = new JapaSession();
        entity.setId(id);
        entity.setUserId(userId);
        entity.setDateKey(
            dto.dateKey() != null && dto.dateKey().matches("^\\d{4}-\\d{2}-\\d{2}$")
                ? dto.dateKey()
                : Instant.now().toString().substring(0, 10)
        );
        entity.setStartedAt(
            dto.startedAt() != null && !dto.startedAt().isBlank()
                ? trimMax(dto.startedAt(), 40)
                : Instant.now().toString()
        );
        entity.setEndedAt(
            dto.endedAt() != null && !dto.endedAt().isBlank()
                ? trimMax(dto.endedAt(), 40)
                : entity.getStartedAt()
        );
        int reps = Math.max(1, dto.totalRepetitions());
        int malas = dto.completedMalas() != null ? Math.max(0, dto.completedMalas()) : reps / 108;
        entity.setTotalRepetitions(reps);
        entity.setCompletedMalas(malas);
        entity.setDurationMs(dto.durationMs() != null ? Math.max(0L, dto.durationMs()) : 0L);
        String st = dto.status() != null && List.of("completed", "partial").contains(dto.status())
                ? dto.status()
                : (malas > 0 ? "completed" : "partial");
        entity.setStatus(st);
        entity.setMantraId(dto.mantraId() != null ? trimMax(dto.mantraId(), 80) : "om-namah-shivaya");
        entity.setMantraName(dto.mantraName() != null ? trimMax(dto.mantraName(), 120) : "Om Namah Shivaya");
        entity.setNotes(dto.notes() != null ? trimMax(dto.notes(), 500) : "");
        return entity;
    }

    private UserSettings defaultSettingsEntity(UserAccount user) {
        UserSettings s = new UserSettings();
        s.setUserId(user.getId());
        s.setDisplayName(user.getName());
        return s;
    }

    private static SettingsDto toSettingsDto(UserSettings s) {
        return new SettingsDto(
            s.getDisplayName(),
            s.getDefaultMantraId(),
            s.getCustomMantraName(),
            s.getDailyGoalReps(),
            s.getTheme(),
            s.isSoundEnabled(),
            s.isHapticsEnabled(),
            s.isParticlesEnabled(),
            s.isShowTransliteration(),
            s.getLastGoalCelebratedDate()
        );
    }

    private static SessionDto toSessionDto(JapaSession s) {
        return new SessionDto(
            s.getId(),
            s.getDateKey(),
            s.getStartedAt(),
            s.getEndedAt(),
            s.getTotalRepetitions(),
            s.getCompletedMalas(),
            s.getDurationMs(),
            s.getStatus(),
            s.getMantraId(),
            s.getMantraName(),
            s.getNotes()
        );
    }

    private static ActiveSessionDto toActiveDto(ActiveMalaState a) {
        return new ActiveSessionDto(
            a.getSessionId(),
            a.getStartedAt(),
            a.getLastUpdatedAt(),
            a.getStatus(),
            a.getCurrentBeadCount(),
            a.getCompletedMalas(),
            a.getTotalRepetitions(),
            a.getElapsedMs(),
            a.getMantraId(),
            a.getCustomMantraName(),
            a.getNotes()
        );
    }

    private static ActiveSessionDto defaultActiveDto(String mantraId, String customName) {
        return new ActiveSessionDto(
            "sess_" + UUID.randomUUID(),
            null,
            Instant.now().toString(),
            "idle",
            0,
            0,
            0,
            0L,
            mantraId != null ? mantraId : "om-namah-shivaya",
            customName != null ? customName : "",
            ""
        );
    }

    private static String trimMax(String value, int maxLen) {
        String t = value.trim();
        return t.length() > maxLen ? t.substring(0, maxLen) : t;
    }
}
