package com.example.login.dto;

import java.util.List;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(String name, String email, String password) {}

    public record LoginRequest(String email, String password) {}

    public record ChangePasswordRequest(String currentPassword, String newPassword) {}

    public record UpdateProfileRequest(String name) {}

    public record UserProfileDto(
        Long id,
        String name,
        String email,
        String createdAt,
        String lastLoginAt,
        long loginCount
    ) {}

    public record AuthResponse(
        String token,
        String expiresAt,
        UserProfileDto user
    ) {}

    public record LoginEventDto(
        Long id,
        String loggedInAt,
        String browser,
        String os,
        String ipAddress,
        String status
    ) {}

    public record ActiveDeviceDto(
        String deviceId,
        String browser,
        String os,
        String createdAt,
        String lastActiveAt,
        String expiresAt,
        boolean current
    ) {}

    public record LoginAnalyticsDto(
        UserProfileDto user,
        long totalSuccessfulLogins,
        long failedLoginAttempts,
        long activeDevicesCount,
        List<ActiveDeviceDto> activeDevices,
        List<LoginEventDto> recentLogins
    ) {}
}
