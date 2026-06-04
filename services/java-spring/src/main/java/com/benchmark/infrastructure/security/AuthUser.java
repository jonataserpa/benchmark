package com.benchmark.infrastructure.security;

import com.benchmark.domain.entities.Role;

import java.util.UUID;

public record AuthUser(UUID sub, String email, Role role) {}
