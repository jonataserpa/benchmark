package com.benchmark.presentation.dto;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import com.benchmark.domain.entities.Role;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String name,
        String cpf,
        LocalDate birthDate,
        Gender gender,
        MaritalStatus maritalStatus,
        String email,
        String phone,
        Role role,
        Instant createdAt,
        Instant updatedAt
) {}
