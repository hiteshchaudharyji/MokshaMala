package com.example.login.dto;

import java.util.List;

public final class PracticeDtos {

    private PracticeDtos() {}

    public record SettingsDto(
        String displayName,
        String defaultMantraId,
        String customMantraName,
        Integer dailyGoalReps,
        String theme,
        Boolean soundEnabled,
        Boolean hapticsEnabled,
        Boolean particlesEnabled,
        Boolean showTransliteration,
        String lastGoalCelebratedDate
    ) {}

    public record SessionDto(
        String id,
        String dateKey,
        String startedAt,
        String endedAt,
        Integer totalRepetitions,
        Integer completedMalas,
        Long durationMs,
        String status,
        String mantraId,
        String mantraName,
        String notes
    ) {}

    public record ActiveSessionDto(
        String id,
        String startedAt,
        String lastUpdatedAt,
        String status,
        Integer currentBeadCount,
        Integer completedMalas,
        Integer totalRepetitions,
        Long elapsedMs,
        String mantraId,
        String customMantraName,
        String notes
    ) {}

    public record PracticeStateDto(
        SettingsDto settings,
        List<SessionDto> sessions,
        ActiveSessionDto activeSession,
        String syncedAt
    ) {}

    public record BulkSessionsRequest(List<SessionDto> sessions) {}

    public record UpdateNotesRequest(String notes) {}
}
