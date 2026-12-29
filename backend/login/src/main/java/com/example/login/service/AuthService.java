package com.example.login.service;

import com.example.login.dto.AuthDtos.*;
import com.example.login.entity.AuthToken;
import com.example.login.entity.LoginEvent;
import com.example.login.entity.UserAccount;
import com.example.login.entity.UserSettings;
import com.example.login.exception.ApiException;
import com.example.login.repository.AuthTokenRepository;
import com.example.login.repository.LoginEventRepository;
import com.example.login.repository.UserAccountRepository;
import com.example.login.repository.UserSettingsRepository;
import com.example.login.security.PasswordHasher;
import com.example.login.security.TokenUtil;
import com.example.login.security.UserAgentParser;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserAccountRepository userRepo;
    private final AuthTokenRepository tokenRepo;
    private final LoginEventRepository loginEventRepo;
    private final UserSettingsRepository settingsRepo;

    @Value("${app.auth.token-expiry-days:30}")
    private long tokenExpiryDays;

    public record AuthenticatedContext(UserAccount user, String tokenHash) {}

    public AuthService(
            UserAccountRepository userRepo,
            AuthTokenRepository tokenRepo,
            LoginEventRepository loginEventRepo,
            UserSettingsRepository settingsRepo) {
        this.userRepo = userRepo;
        this.tokenRepo = tokenRepo;
        this.loginEventRepo = loginEventRepo;
        this.settingsRepo = settingsRepo;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req, String userAgent, String ipAddress) {
        String name = req.name() == null ? "" : req.name().trim();
        String email = normalizeEmail(req.email());
        String password = req.password() == null ? "" : req.password();

        if (name.length() < 2 || name.length() > 80) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Name must be between 2 and 80 characters.");
        }
        if (!EMAIL_PATTERN.matcher(email).matches() || email.length() > 160) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        if (password.length() < 6 || password.length() > 128) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters long.");
        }
        if (userRepo.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        Instant now = Instant.now();
        UserAccount user = new UserAccount();
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(PasswordHasher.hash(password));
        user.setCreatedAt(now);
        user.setLastLoginAt(now);
        user.setLoginCount(1L);
        user = userRepo.save(user);

        // Initialize default user settings tied to the new account
        UserSettings settings = new UserSettings();
        settings.setUserId(user.getId());
        settings.setDisplayName(name);
        settingsRepo.save(settings);

        UserAgentParser.ClientDevice device = UserAgentParser.parse(userAgent);
        recordLoginEvent(user.getId(), now, device, sanitizeIp(ipAddress), "REGISTER");
        AuthTokenResult tokenResult = issueToken(user.getId(), now, device);

        return new AuthResponse(
            tokenResult.plainToken(),
            tokenResult.expiresAt().toString(),
            toProfileDto(user)
        );
    }

    @Transactional(noRollbackFor = ApiException.class)
    public AuthResponse login(LoginRequest req, String userAgent, String ipAddress) {
        String email = normalizeEmail(req.email());
        String password = req.password() == null ? "" : req.password();

        if (!EMAIL_PATTERN.matcher(email).matches() || password.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter both email and password.");
        }

        UserAccount user = userRepo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        Instant now = Instant.now();
        UserAgentParser.ClientDevice device = UserAgentParser.parse(userAgent);
        String ip = sanitizeIp(ipAddress);

        if (!PasswordHasher.verify(password, user.getPasswordHash())) {
            recordLoginEvent(user.getId(), now, device, ip, "FAILED");
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        user.setLastLoginAt(now);
        user.setLoginCount(user.getLoginCount() + 1L);
        userRepo.save(user);

        tokenRepo.deleteByExpiresAtBefore(now);
        recordLoginEvent(user.getId(), now, device, ip, "SUCCESS");
        AuthTokenResult tokenResult = issueToken(user.getId(), now, device);

        return new AuthResponse(
            tokenResult.plainToken(),
            tokenResult.expiresAt().toString(),
            toProfileDto(user)
        );
    }

    @Transactional
    public AuthenticatedContext authenticate(String authorizationHeader) {
        String plainToken = extractBearerToken(authorizationHeader);
        if (plainToken == null || plainToken.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required. Please sign in.");
        }

        String tokenHash = TokenUtil.sha256(plainToken);
        AuthToken token = tokenRepo.findById(tokenHash)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again."));

        Instant now = Instant.now();
        if (token.getExpiresAt().isBefore(now)) {
            tokenRepo.deleteById(tokenHash);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again.");
        }

        UserAccount user = userRepo.findById(token.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Account not found."));

        // Update last active timestamp gently (at most once per minute)
        if (token.getLastActiveAt().isBefore(now.minusSeconds(60))) {
            token.setLastActiveAt(now);
            tokenRepo.save(token);
        }

        return new AuthenticatedContext(user, tokenHash);
    }

    @Transactional
    public void logout(String authorizationHeader) {
        String plainToken = extractBearerToken(authorizationHeader);
        if (plainToken != null && !plainToken.isBlank()) {
            tokenRepo.deleteById(TokenUtil.sha256(plainToken));
        }
    }

    @Transactional
    public void logoutOtherDevices(AuthenticatedContext auth) {
        tokenRepo.deleteByUserIdAndTokenHashNot(auth.user().getId(), auth.tokenHash());
    }

    @Transactional
    public UserProfileDto updateProfile(AuthenticatedContext auth, UpdateProfileRequest req) {
        String name = req.name() == null ? "" : req.name().trim();
        if (name.length() < 2 || name.length() > 80) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Name must be between 2 and 80 characters.");
        }
        UserAccount user = auth.user();
        user.setName(name);
        userRepo.save(user);

        settingsRepo.findById(user.getId()).ifPresent(s -> {
            s.setDisplayName(name);
            settingsRepo.save(s);
        });

        return toProfileDto(user);
    }

    @Transactional
    public void changePassword(AuthenticatedContext auth, ChangePasswordRequest req) {
        String current = req.currentPassword() == null ? "" : req.currentPassword();
        String next = req.newPassword() == null ? "" : req.newPassword();

        UserAccount user = auth.user();
        if (!PasswordHasher.verify(current, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Current password is incorrect.");
        }
        if (next.length() < 6 || next.length() > 128) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters long.");
        }

        user.setPasswordHash(PasswordHasher.hash(next));
        userRepo.save(user);

        // Revoke other signed-in devices for security
        tokenRepo.deleteByUserIdAndTokenHashNot(user.getId(), auth.tokenHash());
    }

    @Transactional(readOnly = true)
    public LoginAnalyticsDto getLoginAnalytics(AuthenticatedContext auth) {
        UserAccount user = auth.user();
        Instant now = Instant.now();

        List<ActiveDeviceDto> activeDevices = tokenRepo
                .findByUserIdOrderByLastActiveAtDesc(user.getId())
                .stream()
                .filter(t -> t.getExpiresAt().isAfter(now))
                .map(t -> new ActiveDeviceDto(
                    t.getTokenHash().substring(0, 12),
                    t.getBrowser(),
                    t.getOs(),
                    t.getCreatedAt().toString(),
                    t.getLastActiveAt().toString(),
                    t.getExpiresAt().toString(),
                    t.getTokenHash().equals(auth.tokenHash())
                ))
                .toList();

        List<LoginEventDto> recentLogins = loginEventRepo
                .findTop25ByUserIdOrderByLoggedInAtDesc(user.getId())
                .stream()
                .map(ev -> new LoginEventDto(
                    ev.getId(),
                    ev.getLoggedInAt().toString(),
                    ev.getBrowser(),
                    ev.getOs(),
                    ev.getIpAddress(),
                    ev.getStatus()
                ))
                .toList();

        long successfulLogins = loginEventRepo.countByUserIdAndStatusIn(
            user.getId(), List.of("SUCCESS", "REGISTER")
        );
        long failedAttempts = loginEventRepo.countByUserIdAndStatus(user.getId(), "FAILED");

        return new LoginAnalyticsDto(
            toProfileDto(user),
            successfulLogins,
            failedAttempts,
            activeDevices.size(),
            activeDevices,
            recentLogins
        );
    }

    private record AuthTokenResult(String plainToken, Instant expiresAt) {}

    private AuthTokenResult issueToken(Long userId, Instant now, UserAgentParser.ClientDevice device) {
        String plainToken = TokenUtil.generateToken();
        Instant expiresAt = now.plus(Math.max(1L, tokenExpiryDays), ChronoUnit.DAYS);

        AuthToken entity = new AuthToken();
        entity.setTokenHash(TokenUtil.sha256(plainToken));
        entity.setUserId(userId);
        entity.setBrowser(device.browser());
        entity.setOs(device.os());
        entity.setCreatedAt(now);
        entity.setLastActiveAt(now);
        entity.setExpiresAt(expiresAt);
        tokenRepo.save(entity);

        return new AuthTokenResult(plainToken, expiresAt);
    }

    private void recordLoginEvent(
            Long userId,
            Instant now,
            UserAgentParser.ClientDevice device,
            String ipAddress,
            String status) {
        LoginEvent ev = new LoginEvent();
        ev.setUserId(userId);
        ev.setLoggedInAt(now);
        ev.setBrowser(device.browser());
        ev.setOs(device.os());
        ev.setIpAddress(ipAddress);
        ev.setStatus(status);
        loginEventRepo.save(ev);
    }

    public static UserProfileDto toProfileDto(UserAccount user) {
        return new UserProfileDto(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getCreatedAt() != null ? user.getCreatedAt().toString() : null,
            user.getLastLoginAt() != null ? user.getLastLoginAt().toString() : null,
            user.getLoginCount()
        );
    }

    private static String normalizeEmail(String raw) {
        return raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
    }

    private static String extractBearerToken(String header) {
        if (header == null) return null;
        if (header.startsWith("Bearer ") || header.startsWith("bearer ")) {
            return header.substring(7).trim();
        }
        return null;
    }

    private static String sanitizeIp(String raw) {
        if (raw == null || raw.isBlank()) return "unknown";
        String first = raw.split(",")[0].trim();
        return first.length() > 64 ? first.substring(0, 64) : first;
    }
}
