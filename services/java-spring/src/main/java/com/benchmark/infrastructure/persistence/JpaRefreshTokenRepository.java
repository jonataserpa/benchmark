package com.benchmark.infrastructure.persistence;

import com.benchmark.domain.repositories.RefreshTokenRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JpaRefreshTokenRepository implements RefreshTokenRepository {

    private final RefreshTokenSpringDataRepository repository;

    public JpaRefreshTokenRepository(RefreshTokenSpringDataRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional
    public void create(UUID userId, String token, Instant expiresAt) {
        RefreshTokenJpaEntity entity = new RefreshTokenJpaEntity();
        entity.setId(UUID.randomUUID());
        entity.setUserId(userId);
        entity.setToken(token);
        entity.setExpiresAt(expiresAt);
        entity.setCreatedAt(Instant.now());
        repository.save(entity);
    }

    @Override
    public Optional<StoredToken> findByToken(String token) {
        return repository.findByToken(token)
                .map(e -> new StoredToken(e.getUserId(), e.getExpiresAt()));
    }

    @Override
    @Transactional
    public void deleteByToken(String token) {
        repository.deleteByToken(token);
    }

    @Override
    @Transactional
    public void deleteByUserId(UUID userId) {
        repository.deleteByUserId(userId);
    }
}
