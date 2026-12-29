package com.example.login.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "user_settings")
public class UserSettings {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName = "Practitioner";

    @Column(name = "default_mantra_id", nullable = false, length = 80)
    private String defaultMantraId = "om-namah-shivaya";

    @Column(name = "custom_mantra_name", length = 120)
    private String customMantraName = "";

    @Column(name = "daily_goal_reps", nullable = false)
    private int dailyGoalReps = 108;

    @Column(nullable = false, length = 10)
    private String theme = "dark";

    @Column(name = "sound_enabled", nullable = false)
    private boolean soundEnabled = true;

    @Column(name = "haptics_enabled", nullable = false)
    private boolean hapticsEnabled = true;

    @Column(name = "particles_enabled", nullable = false)
    private boolean particlesEnabled = true;

    @Column(name = "show_transliteration", nullable = false)
    private boolean showTransliteration = true;

    @Column(name = "last_goal_celebrated_date", length = 10)
    private String lastGoalCelebratedDate;

    public UserSettings() {}

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public String getDefaultMantraId() { return defaultMantraId; }
    public void setDefaultMantraId(String defaultMantraId) { this.defaultMantraId = defaultMantraId; }

    public String getCustomMantraName() { return customMantraName; }
    public void setCustomMantraName(String customMantraName) { this.customMantraName = customMantraName; }

    public int getDailyGoalReps() { return dailyGoalReps; }
    public void setDailyGoalReps(int dailyGoalReps) { this.dailyGoalReps = dailyGoalReps; }

    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }

    public boolean isSoundEnabled() { return soundEnabled; }
    public void setSoundEnabled(boolean soundEnabled) { this.soundEnabled = soundEnabled; }

    public boolean isHapticsEnabled() { return hapticsEnabled; }
    public void setHapticsEnabled(boolean hapticsEnabled) { this.hapticsEnabled = hapticsEnabled; }

    public boolean isParticlesEnabled() { return particlesEnabled; }
    public void setParticlesEnabled(boolean particlesEnabled) { this.particlesEnabled = particlesEnabled; }

    public boolean isShowTransliteration() { return showTransliteration; }
    public void setShowTransliteration(boolean showTransliteration) { this.showTransliteration = showTransliteration; }

    public String getLastGoalCelebratedDate() { return lastGoalCelebratedDate; }
    public void setLastGoalCelebratedDate(String lastGoalCelebratedDate) { this.lastGoalCelebratedDate = lastGoalCelebratedDate; }
}
