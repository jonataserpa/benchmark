package com.benchmark.application.usecases;

import com.benchmark.domain.entities.User;
import com.benchmark.domain.errors.DomainException;
import com.benchmark.domain.repositories.RefreshTokenRepository;
import com.benchmark.domain.repositories.TokenService;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class RefreshTokenUseCase {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final TokenService tokenService;
    private final int accessExpiresIn;
    private final int refreshExpiresIn;

    public RefreshTokenUseCase(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            TokenService tokenService,
            @Value("${app.jwt.access-expires-in}") int accessExpiresIn,
            @Value("${app.jwt.refresh-expires-in}") int refreshExpiresIn
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.tokenService = tokenService;
        this.accessExpiresIn = accessExpiresIn;
        this.refreshExpiresIn = refreshExpiresIn;
    }

    public LoginUseCase.TokenResult execute(String refreshToken) {
        RefreshTokenRepository.StoredToken stored = refreshTokenRepository.findByToken(refreshToken)
                .orElseThrow(() -> new DomainException("UNAUTHORIZED", "Refresh token inválido ou expirado"));

        if (stored.expiresAt().isBefore(Instant.now())) {
            throw new DomainException("UNAUTHORIZED", "Refresh token inválido ou expirado");
        }

        User user = userRepository.findById(stored.userId())
                .orElseThrow(() -> new DomainException("UNAUTHORIZED", "Usuário não encontrado"));

        refreshTokenRepository.deleteByToken(refreshToken);

        String accessToken = tokenService.generateAccessToken(
                new TokenService.AccessTokenPayload(user.getId(), user.getEmail(), user.getRole())
        );
        String newRefreshToken = tokenService.generateRefreshToken();
        Instant expiresAt = Instant.now().plus(refreshExpiresIn, ChronoUnit.SECONDS);
        refreshTokenRepository.create(user.getId(), newRefreshToken, expiresAt);

        return new LoginUseCase.TokenResult(accessToken, newRefreshToken, accessExpiresIn);
    }
}
