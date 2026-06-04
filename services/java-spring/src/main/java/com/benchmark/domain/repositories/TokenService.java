package com.benchmark.domain.repositories;

import com.benchmark.domain.entities.Role;

import java.util.UUID;

public interface TokenService {

    record AccessTokenPayload(UUID sub, String email, Role role) {}

    String generateAccessToken(AccessTokenPayload payload);

    String generateRefreshToken();

    AccessTokenPayload verifyAccessToken(String token);
}
