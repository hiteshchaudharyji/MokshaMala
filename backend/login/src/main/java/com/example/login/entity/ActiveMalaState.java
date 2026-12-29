package com.example.login.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "active_mala_state")
public class ActiveMalaState {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "session_id", nullable = false, length = 80)
    private String sessionId;

    @Column(name = "started_at", length = 40)
    private String startedAt;

    @Column(name = "last_updated_at", nullable = false, length = 40)
    private String lastUpdatedAt;

    @Column(nullable = false, length = 24)
    private String status = "idle";

    @Column(name = "current_bead_count", nullable = false)
    private int currentBeadCount = 0;

    @Column(name = "completed_malas", nullable = false)
    private int completedMalas = 0;

    @Column(name = "total_repetitions", nullable = false)
    private int totalRepetitions = 0;

    @Column(name = "elapsed_ms", nullable = false)
    private long elapsedMs = 0L;

    @Column(name = "mantra_id", nullable = false, length = 80)
    private String mantraId = "om-namah-shivaya";

    @Column(name = "custom_mantra_name", length = 120)
    private String customMantraName = "";

    @Column(length = 500)
    private String notes = "";

    public ActiveMalaState() {}

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }

    public String getStartedAt() { return startedAt; }
    public void setStartedAt(String startedAt) { this.startedAt = startedAt; }

    public String getLastUpdatedAt() { return lastUpdatedAt; }
    public void setLastUpdatedAt(String lastUpdatedAt) { this.lastUpdatedAt = lastUpdatedAt; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public int getCurrentBeadCount() { return currentBeadCount; }
    public void setCurrentBeadCount(int currentBeadCount) { this.currentBeadCount = currentBeadCount; }

    public int getCompletedMalas() { return completedMalas; }
    public void setCompletedMalas(int completedMalas) { this.completedMalas = completedMalas; }

    public int getTotalRepetitions() { return totalRepetitions; }
    public void setTotalRepetitions(int totalRepetitions) { this.totalRepetitions = totalRepetitions; }

    public long getElapsedMs() { return elapsedMs; }
    public void setElapsedMs(long elapsedMs) { this.elapsedMs = elapsedMs; }

    public String getMantraId() { return mantraId; }
    public void setMantraId(String mantraId) { this.mantraId = mantraId; }

    public String getCustomMantraName() { return customMantraName; }
    public void setCustomMantraName(String customMantraName) { this.customMantraName = customMantraName; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
