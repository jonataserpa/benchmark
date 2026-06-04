package com.benchmark.domain.repositories;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import com.benchmark.domain.entities.Role;
import com.benchmark.domain.entities.User;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository {

    record CreateUserData(
            String name,
            String cpf,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone,
            String passwordHash,
            Role role
    ) {}

    record UpdateUserData(
            String name,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone
    ) {}

    record PaginationParams(int page, int limit) {}

    record Pagination(int page, int limit, long total, int totalPages) {}

    record PaginatedResult<T>(java.util.List<T> data, Pagination pagination) {}

    User create(CreateUserData data);

    Optional<User> findById(UUID id);

    Optional<User> findByEmail(String email);

    Optional<User> findByCpf(String cpf);

    PaginatedResult<User> findAll(PaginationParams params);

    User update(UUID id, UpdateUserData data);

    void delete(UUID id);

    User incrementFailedLogins(UUID id);

    void resetFailedLogins(UUID id);

    void lockAccount(UUID id, Instant until);
}
