package com.benchmark.domain.entities;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public class User {

    private final UUID id;
    private final String name;
    private final String cpf;
    private final LocalDate birthDate;
    private final Gender gender;
    private final MaritalStatus maritalStatus;
    private final String email;
    private final String phone;
    private final String passwordHash;
    private final Role role;
    private final int failedLogins;
    private final Instant lockedUntil;
    private final Instant createdAt;
    private final Instant updatedAt;

    private User(
            UUID id,
            String name,
            String cpf,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone,
            String passwordHash,
            Role role,
            int failedLogins,
            Instant lockedUntil,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = id;
        this.name = name;
        this.cpf = cpf;
        this.birthDate = birthDate;
        this.gender = gender;
        this.maritalStatus = maritalStatus;
        this.email = email;
        this.phone = phone;
        this.passwordHash = passwordHash;
        this.role = role;
        this.failedLogins = failedLogins;
        this.lockedUntil = lockedUntil;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static User create(
            String name,
            String cpf,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone,
            String passwordHash,
            Role role
    ) {
        Instant now = Instant.now();
        return new User(
                UUID.randomUUID(),
                name.trim(),
                cpf,
                birthDate,
                gender,
                maritalStatus,
                email.toLowerCase(),
                phone,
                passwordHash,
                role,
                0,
                null,
                now,
                now
        );
    }

    public static User restore(
            UUID id,
            String name,
            String cpf,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone,
            String passwordHash,
            Role role,
            int failedLogins,
            Instant lockedUntil,
            Instant createdAt,
            Instant updatedAt
    ) {
        return new User(
                id, name, cpf, birthDate, gender, maritalStatus, email, phone,
                passwordHash, role, failedLogins, lockedUntil, createdAt, updatedAt
        );
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getCpf() {
        return cpf;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public Gender getGender() {
        return gender;
    }

    public MaritalStatus getMaritalStatus() {
        return maritalStatus;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Role getRole() {
        return role;
    }

    public int getFailedLogins() {
        return failedLogins;
    }

    public Instant getLockedUntil() {
        return lockedUntil;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public boolean isLocked() {
        return lockedUntil != null && lockedUntil.isAfter(Instant.now());
    }

    public boolean canBeAccessedBy(UUID requesterId, Role requesterRole) {
        if (requesterRole == Role.ADMIN || requesterRole == Role.OPERATOR) {
            return true;
        }
        return id.equals(requesterId);
    }

    public boolean canBeModifiedBy(UUID requesterId, Role requesterRole) {
        if (requesterRole == Role.ADMIN) {
            return true;
        }
        return id.equals(requesterId);
    }

    public User withFailedLogins(int failedLogins) {
        return new User(
                id, name, cpf, birthDate, gender, maritalStatus, email, phone,
                passwordHash, role, failedLogins, lockedUntil, createdAt, updatedAt
        );
    }

    public User withLock(Instant until) {
        return new User(
                id, name, cpf, birthDate, gender, maritalStatus, email, phone,
                passwordHash, role, failedLogins, until, createdAt, updatedAt
        );
    }

    public User withResetLock() {
        return new User(
                id, name, cpf, birthDate, gender, maritalStatus, email, phone,
                passwordHash, role, 0, null, createdAt, updatedAt
        );
    }

    public User withUpdates(
            String name,
            LocalDate birthDate,
            Gender gender,
            MaritalStatus maritalStatus,
            String email,
            String phone,
            Instant updatedAt
    ) {
        return new User(
                id,
                name != null ? name : this.name,
                cpf,
                birthDate != null ? birthDate : this.birthDate,
                gender != null ? gender : this.gender,
                maritalStatus != null ? maritalStatus : this.maritalStatus,
                email != null ? email.toLowerCase() : this.email,
                phone != null ? phone : this.phone,
                passwordHash,
                role,
                failedLogins,
                lockedUntil,
                createdAt,
                updatedAt
        );
    }
}
