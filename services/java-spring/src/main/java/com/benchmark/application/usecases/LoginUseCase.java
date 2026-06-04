package com.benchmark.application.usecases;

import com.benchmark.domain.entities.User;
import com.benchmark.domain.errors.DomainException;
import com.benchmark.domain.repositories.PasswordHasher;
import com.benchmark.domain.repositories.RefreshTokenRepository;
import com.benchmark.domain.repositories.TokenService;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class LoginUseCase {

    private static final int MAX_FAILED_LOGINS = 5;
    private static final int LOCKOUT_MINUTES = 15;

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordHasher passwordHasher;
    private final TokenService tokenService;
    private final int accessExpiresIn;
    private final int refreshExpiresIn;

    public LoginUseCase(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordHasher passwordHasher,
            TokenService tokenService,
            @Value("${app.jwt.access-expires-in}") int accessExpiresIn,
            @Value("${app.jwt.refresh-expires-in}") int refreshExpiresIn
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
        this.accessExpiresIn = accessExpiresIn;
        this.refreshExpiresIn = refreshExpiresIn;
    }

    public TokenResult execute(String email, String password) {
        User user = userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new DomainException("UNAUTHORIZED", "Credenciais inválidas"));

        if (user.isLocked()) {
            throw new DomainException("UNAUTHORIZED", "Conta bloqueada temporariamente");
        }

        if (!passwordHasher.compare(password, user.getPasswordHash())) {
            User updated = userRepository.incrementFailedLogins(user.getId());
            if (updated.getFailedLogins() >= MAX_FAILED_LOGINS) {
                Instant until = Instant.now().plus(LOCKOUT_MINUTES, ChronoUnit.MINUTES);
                userRepository.lockAccount(user.getId(), until);
            }
            throw new DomainException("UNAUTHORIZED", "Credenciais inválidas");
        }

        userRepository.resetFailedLogins(user.getId());
        return issueTokens(user);
    }

    private TokenResult issueTokens(User user) {
        String accessToken = tokenService.generateAccessToken(
                new TokenService.AccessTokenPayload(user.getId(), user.getEmail(), user.getRole())
        );
        String refreshToken = tokenService.generateRefreshToken();
        Instant expiresAt = Instant.now().plus(refreshExpiresIn, ChronoUnit.SECONDS);
        refreshTokenRepository.create(user.getId(), refreshToken, expiresAt);

        return new TokenResult(accessToken, refreshToken, accessExpiresIn);
    }

    public record TokenResult(String accessToken, String refreshToken, int expiresIn) {}
}
