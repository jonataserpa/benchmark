package com.benchmark.presentation.dto;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record UpdateUserRequest(
        @Size(min = 2, max = 120) String name,
        LocalDate birthDate,
        Gender gender,
        MaritalStatus maritalStatus,
        @Email String email,
        @Pattern(regexp = "^\\+[1-9]\\d{1,14}$") String phone
) {}
