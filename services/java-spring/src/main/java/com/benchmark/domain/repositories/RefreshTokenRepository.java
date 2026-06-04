package com.benchmark.domain.repositories;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository {

    record StoredToken(UUID userId, Instant expiresAt) {}

    void create(UUID userId, String token, Instant expiresAt);

    Optional<StoredToken> findByToken(String token);

    void deleteByToken(String token);

    void deleteByUserId(UUID userId);
}
