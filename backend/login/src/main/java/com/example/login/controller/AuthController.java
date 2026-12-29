package com.example.login.controller;

import com.example.login.dto.AuthDtos.*;
import com.example.login.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @RequestBody RegisterRequest body,
            HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        String ip = extractClientIp(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.register(body, ua, ip));
    }

    @PostMapping("/login")
    public AuthResponse login(
            @RequestBody LoginRequest body,
            HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        String ip = extractClientIp(request);
        return authService.login(body, ua, ip);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        authService.logout(authHeader);
        return Map.of("ok", true);
    }

    @PostMapping("/logout-others")
    public Map<String, Object> logoutOthers(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        var ctx = authService.authenticate(authHeader);
        authService.logoutOtherDevices(ctx);
        return Map.of("ok", true);
    }

    @GetMapping("/me")
    public LoginAnalyticsDto me(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        var ctx = authService.authenticate(authHeader);
        return authService.getLoginAnalytics(ctx);
    }

    @PutMapping("/profile")
    public UserProfileDto updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody UpdateProfileRequest body) {
        var ctx = authService.authenticate(authHeader);
        return authService.updateProfile(ctx, body);
    }

    @PutMapping("/password")
    public Map<String, Object> changePassword(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody ChangePasswordRequest body) {
        var ctx = authService.authenticate(authHeader);
        authService.changePassword(ctx, body);
        return Map.of("ok", true);
    }

    private static String extractClientIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
