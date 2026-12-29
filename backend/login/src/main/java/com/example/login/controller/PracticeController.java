package com.example.login.controller;

import com.example.login.dto.PracticeDtos.*;
import com.example.login.service.AuthService;
import com.example.login.service.PracticeService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/practice")
public class PracticeController {

    private final AuthService authService;
    private final PracticeService practiceService;

    public PracticeController(AuthService authService, PracticeService practiceService) {
        this.authService = authService;
        this.practiceService = practiceService;
    }

    @GetMapping("/state")
    public PracticeStateDto getState(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        var ctx = authService.authenticate(authHeader);
        return practiceService.getPracticeState(ctx.user());
    }

    @PutMapping("/settings")
    public SettingsDto updateSettings(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody SettingsDto body) {
        var ctx = authService.authenticate(authHeader);
        return practiceService.updateSettings(ctx.user(), body);
    }

    @PutMapping("/active")
    public ActiveSessionDto saveActive(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody ActiveSessionDto body) {
        var ctx = authService.authenticate(authHeader);
        return practiceService.saveActiveState(ctx.user(), body);
    }

    @PostMapping("/sessions")
    public SessionDto upsertSession(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody SessionDto body) {
        var ctx = authService.authenticate(authHeader);
        return practiceService.upsertSession(ctx.user(), body);
    }

    @PostMapping("/sessions/bulk")
    public List<SessionDto> bulkUpsert(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody BulkSessionsRequest body) {
        var ctx = authService.authenticate(authHeader);
        return practiceService.bulkUpsertSessions(ctx.user(), body.sessions());
    }

    @PatchMapping("/sessions/{id}/notes")
    public SessionDto updateNotes(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody UpdateNotesRequest body) {
        var ctx = authService.authenticate(authHeader);
        return practiceService.updateNotes(ctx.user(), id, body.notes());
    }

    @DeleteMapping("/sessions/{id}")
    public Map<String, Object> deleteSession(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id) {
        var ctx = authService.authenticate(authHeader);
        practiceService.deleteSession(ctx.user(), id);
        return Map.of("ok", true);
    }

    @DeleteMapping("/all")
    public Map<String, Object> clearAll(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        var ctx = authService.authenticate(authHeader);
        practiceService.clearPracticeData(ctx.user());
        return Map.of("ok", true);
    }
}
