package com.example.login.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "japa_sessions",
    indexes = {
        @Index(name = "idx_japa_sessions_user_date", columnList = "user_id, date_key"),
        @Index(name = "idx_japa_sessions_user_start", columnList = "user_id, started_at")
    }
)
public class JapaSession {

    @Id
    @Column(length = 80)
    private String id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "date_key", nullable = false, length = 10)
    private String dateKey;

    @Column(name = "started_at", nullable = false, length = 40)
    private String startedAt;

    @Column(name = "ended_at", nullable = false, length = 40)
    private String endedAt;

    @Column(name = "total_repetitions", nullable = false)
    private int totalRepetitions;

    @Column(name = "completed_malas", nullable = false)
    private int completedMalas;

    @Column(name = "duration_ms", nullable = false)
    private long durationMs;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "mantra_id", nullable = false, length = 80)
    private String mantraId;

    @Column(name = "mantra_name", nullable = false, length = 120)
    private String mantraName;

    @Column(length = 500)
    private String notes = "";

    public JapaSession() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getDateKey() { return dateKey; }
    public void setDateKey(String dateKey) { this.dateKey = dateKey; }

    public String getStartedAt() { return startedAt; }
    public void setStartedAt(String startedAt) { this.startedAt = startedAt; }

    public String getEndedAt() { return endedAt; }
    public void setEndedAt(String endedAt) { this.endedAt = endedAt; }

    public int getTotalRepetitions() { return totalRepetitions; }
    public void setTotalRepetitions(int totalRepetitions) { this.totalRepetitions = totalRepetitions; }

    public int getCompletedMalas() { return completedMalas; }
    public void setCompletedMalas(int completedMalas) { this.completedMalas = completedMalas; }

    public long getDurationMs() { return durationMs; }
    public void setDurationMs(long durationMs) { this.durationMs = durationMs; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getMantraId() { return mantraId; }
    public void setMantraId(String mantraId) { this.mantraId = mantraId; }

    public String getMantraName() { return mantraName; }
    public void setMantraName(String mantraName) { this.mantraName = mantraName; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
