package com.benchmark.presentation.controllers;

import com.benchmark.infrastructure.config.AppProperties;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class HealthController {

    private final String serviceName;

    public HealthController(AppProperties properties) {
        this.serviceName = properties.serviceName();
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "ok",
                "service", serviceName,
                "timestamp", Instant.now().toString()
        ));
    }
}
