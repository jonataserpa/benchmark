package com.benchmark.infrastructure.seed;

import com.benchmark.domain.entities.Gender;
import com.benchmark.domain.entities.MaritalStatus;
import com.benchmark.domain.entities.Role;
import com.benchmark.domain.repositories.PasswordHasher;
import com.benchmark.domain.repositories.TokenService;
import com.benchmark.domain.repositories.UserRepository;
import com.benchmark.infrastructure.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class SeedRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedRunner.class);

    private final UserRepository userRepository;
    private final PasswordHasher passwordHasher;
    private final TokenService tokenService;
    private final AppProperties properties;

    public SeedRunner(
            UserRepository userRepository,
            PasswordHasher passwordHasher,
            TokenService tokenService,
            AppProperties properties
    ) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
        this.properties = properties;
    }

    @Override
    public void run(String... args) {
        String adminEmail = properties.admin().email();

        if (userRepository.findByEmail(adminEmail).isEmpty()) {
            userRepository.create(new UserRepository.CreateUserData(
                    "Admin Benchmark",
                    "52998224725",
                    LocalDate.of(1990, 1, 1),
                    Gender.NOT_INFORMED,
                    MaritalStatus.SINGLE,
                    adminEmail,
                    null,
                    passwordHasher.hash(properties.admin().password()),
                    Role.ADMIN
            ));
            log.info("Admin user created");
        } else {
            log.info("Admin user already exists");
        }

        userRepository.findByEmail(adminEmail).ifPresent(admin -> {
            String accessToken = tokenService.generateAccessToken(
                    new TokenService.AccessTokenPayload(admin.getId(), admin.getEmail(), admin.getRole())
            );
            System.out.println("\n=== Admin JWT (use for k6/tests) ===");
            System.out.println(accessToken);
            System.out.println("=====================================\n");
        });
    }
}
