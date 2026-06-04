package com.benchmark.presentation.controllers;

import com.benchmark.application.usecases.LoginUseCase;
import com.benchmark.application.usecases.RefreshTokenUseCase;
import com.benchmark.infrastructure.logging.RequestLoggingFilter;
import com.benchmark.presentation.dto.LoginRequest;
import com.benchmark.presentation.dto.RefreshRequest;
import com.benchmark.presentation.dto.TokenResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final LoginUseCase loginUseCase;
    private final RefreshTokenUseCase refreshTokenUseCase;
    private final String serviceName;
    private final ObjectMapper objectMapper;

    public AuthController(
            LoginUseCase loginUseCase,
            RefreshTokenUseCase refreshTokenUseCase,
            com.benchmark.infrastructure.config.AppProperties properties,
            ObjectMapper objectMapper
    ) {
        this.loginUseCase = loginUseCase;
        this.refreshTokenUseCase = refreshTokenUseCase;
        this.serviceName = properties.serviceName();
        this.objectMapper = objectMapper;
    }

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        LoginUseCase.TokenResult result = loginUseCase.execute(request.email(), request.password());
        logAudit("login_success", RequestLoggingFilter.getTraceId(httpRequest), null);
        return ResponseEntity.ok(toResponse(result));
    }

    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        LoginUseCase.TokenResult result = refreshTokenUseCase.execute(request.refreshToken());
        return ResponseEntity.ok(toResponse(result));
    }

    private TokenResponse toResponse(LoginUseCase.TokenResult result) {
        return new TokenResponse(result.accessToken(), result.refreshToken(), result.expiresIn());
    }

    private void logAudit(String message, String traceId, String userId) {
        ObjectNode entry = objectMapper.createObjectNode();
        entry.put("timestamp", java.time.Instant.now().toString());
        entry.put("level", "info");
        entry.put("service", serviceName);
        entry.put("traceId", traceId);
        entry.put("message", message);
        if (userId != null) {
            entry.put("userId", userId);
        }
        try {
            log.info(objectMapper.writeValueAsString(entry));
        } catch (Exception e) {
            log.warn("Failed to serialize audit log", e);
        }
    }
}
