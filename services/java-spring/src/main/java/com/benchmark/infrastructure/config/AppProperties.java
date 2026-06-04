package com.benchmark.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String serviceName,
        String apiKey,
        Jwt jwt,
        int bcryptRounds,
        String corsOrigin,
        RateLimit rateLimit,
        Admin admin
) {
    public record Jwt(String privateKey, String publicKey, int accessExpiresIn, int refreshExpiresIn) {}

    public record RateLimit(int max, long windowMs) {}

    public record Admin(String email, String password) {}
}
