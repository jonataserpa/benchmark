package com.benchmark.presentation.dto;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import com.benchmark.domain.entities.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateUserRequest(
        @NotBlank @Size(min = 2, max = 120) String name,
        @NotBlank @Pattern(regexp = "^\\d{11}$") String cpf,
        @NotNull LocalDate birthDate,
        @NotNull Gender gender,
        @NotNull MaritalStatus maritalStatus,
        @NotBlank @Email String email,
        @Pattern(regexp = "^\\+[1-9]\\d{1,14}$") String phone,
        @NotBlank @Size(min = 8) String password,
        Role role
) {}
