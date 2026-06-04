package com.benchmark.infrastructure.auth;

import com.benchmark.domain.repositories.PasswordHasher;
import com.benchmark.infrastructure.config.AppProperties;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class BcryptPasswordHasher implements PasswordHasher {

    private final BCryptPasswordEncoder encoder;

    public BcryptPasswordHasher(AppProperties properties) {
        this(properties.bcryptRounds());
    }

    BcryptPasswordHasher(int rounds) {
        this.encoder = new BCryptPasswordEncoder(rounds);
    }

    @Override
    public String hash(String password) {
        return encoder.encode(password);
    }

    @Override
    public boolean compare(String password, String hash) {
        return encoder.matches(password, hash);
    }
}
