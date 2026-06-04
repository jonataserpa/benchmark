package com.benchmark.infrastructure.persistence;

import com.benchmark.domain.entities.User;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JpaUserRepository implements UserRepository {

    private final UserSpringDataRepository repository;

    public JpaUserRepository(UserSpringDataRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional
    public User create(CreateUserData data) {
        Instant now = Instant.now();
        User domain = User.create(
                data.name(),
                data.cpf(),
                data.birthDate(),
                data.gender(),
                data.maritalStatus(),
                data.email(),
                data.phone(),
                data.passwordHash(),
                data.role()
        );

        UserJpaEntity entity = new UserJpaEntity();
        entity.setId(domain.getId());
        entity.setName(domain.getName());
        entity.setCpf(domain.getCpf());
        entity.setBirthDate(domain.getBirthDate());
        entity.setGender(domain.getGender());
        entity.setMaritalStatus(domain.getMaritalStatus());
        entity.setEmail(domain.getEmail());
        entity.setPhone(domain.getPhone());
        entity.setPasswordHash(domain.getPasswordHash());
        entity.setRole(domain.getRole());
        entity.setFailedLogins(0);
        entity.setLockedUntil(null);
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);

        return toDomain(repository.save(entity));
    }

    @Override
    public Optional<User> findById(UUID id) {
        return repository.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return repository.findByEmail(email.toLowerCase()).map(this::toDomain);
    }

    @Override
    public Optional<User> findByCpf(String cpf) {
        return repository.findByCpf(cpf).map(this::toDomain);
    }

    @Override
    public PaginatedResult<User> findAll(PaginationParams params) {
        PageRequest pageRequest = PageRequest.of(
                params.page() - 1,
                params.limit(),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );
        Page<UserJpaEntity> page = repository.findAll(pageRequest);
        List<User> users = page.getContent().stream().map(this::toDomain).toList();
        int totalPages = page.getTotalPages();
        Pagination pagination = new Pagination(
                params.page(),
                params.limit(),
                page.getTotalElements(),
                totalPages
        );
        return new PaginatedResult<>(users, pagination);
    }

    @Override
    @Transactional
    public User update(UUID id, UpdateUserData data) {
        UserJpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new IllegalStateException("User not found: " + id));

        if (data.name() != null) {
            entity.setName(data.name());
        }
        if (data.birthDate() != null) {
            entity.setBirthDate(data.birthDate());
        }
        if (data.gender() != null) {
            entity.setGender(data.gender());
        }
        if (data.maritalStatus() != null) {
            entity.setMaritalStatus(data.maritalStatus());
        }
        if (data.email() != null) {
            entity.setEmail(data.email().toLowerCase());
        }
        if (data.phone() != null) {
            entity.setPhone(data.phone());
        }
        entity.setUpdatedAt(Instant.now());

        return toDomain(repository.save(entity));
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        repository.deleteById(id);
    }

    @Override
    @Transactional
    public User incrementFailedLogins(UUID id) {
        UserJpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new IllegalStateException("User not found: " + id));
        entity.setFailedLogins(entity.getFailedLogins() + 1);
        entity.setUpdatedAt(Instant.now());
        return toDomain(repository.save(entity));
    }

    @Override
    @Transactional
    public void resetFailedLogins(UUID id) {
        UserJpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new IllegalStateException("User not found: " + id));
        entity.setFailedLogins(0);
        entity.setLockedUntil(null);
        entity.setUpdatedAt(Instant.now());
        repository.save(entity);
    }

    @Override
    @Transactional
    public void lockAccount(UUID id, Instant until) {
        UserJpaEntity entity = repository.findById(id)
                .orElseThrow(() -> new IllegalStateException("User not found: " + id));
        entity.setLockedUntil(until);
        entity.setUpdatedAt(Instant.now());
        repository.save(entity);
    }

    private User toDomain(UserJpaEntity entity) {
        return User.restore(
                entity.getId(),
                entity.getName(),
                entity.getCpf(),
                entity.getBirthDate(),
                entity.getGender(),
                entity.getMaritalStatus(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getPasswordHash(),
                entity.getRole(),
                entity.getFailedLogins(),
                entity.getLockedUntil(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
