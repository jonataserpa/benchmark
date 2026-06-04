package com.benchmark.infrastructure.auth;

import com.benchmark.domain.entities.Role;
import com.benchmark.domain.repositories.TokenService;
import com.benchmark.infrastructure.config.AppProperties;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.text.ParseException;
import java.time.Instant;
import java.util.Date;
import java.util.HexFormat;
import java.util.UUID;

@Component
public class JwtTokenService implements TokenService {

    private final RsaKeyProvider keyProvider;
    private final int accessExpiresIn;
    private final SecureRandom secureRandom = new SecureRandom();

    public JwtTokenService(RsaKeyProvider keyProvider, AppProperties properties) {
        this(keyProvider, properties.jwt().accessExpiresIn());
    }

    JwtTokenService(RsaKeyProvider keyProvider, int accessExpiresIn) {
        this.keyProvider = keyProvider;
        this.accessExpiresIn = accessExpiresIn;
    }

    @Override
    public String generateAccessToken(AccessTokenPayload payload) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(accessExpiresIn);

        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(payload.sub().toString())
                .claim("email", payload.email())
                .claim("role", payload.role().name())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(expiry))
                .build();

        SignedJWT signedJwt = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).build(),
                claims
        );

        try {
            signedJwt.sign(new RSASSASigner(keyProvider.getPrivateKey()));
            return signedJwt.serialize();
        } catch (JOSEException e) {
            throw new IllegalStateException("Failed to sign JWT", e);
        }
    }

    @Override
    public String generateRefreshToken() {
        byte[] bytes = new byte[64];
        secureRandom.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    @Override
    public AccessTokenPayload verifyAccessToken(String token) {
        try {
            SignedJWT signedJwt = SignedJWT.parse(token);
            if (!signedJwt.verify(new RSASSAVerifier(keyProvider.getPublicKey()))) {
                throw new IllegalArgumentException("Invalid token signature");
            }

            JWTClaimsSet claims = signedJwt.getJWTClaimsSet();
            Date expiration = claims.getExpirationTime();
            if (expiration == null || expiration.before(new Date())) {
                throw new IllegalArgumentException("Token expired");
            }

            UUID sub = UUID.fromString(claims.getSubject());
            String email = claims.getStringClaim("email");
            String roleStr = claims.getStringClaim("role");
            Role role = Role.valueOf(roleStr);

            return new AccessTokenPayload(sub, email, role);
        } catch (ParseException | JOSEException e) {
            throw new IllegalArgumentException("Invalid token", e);
        }
    }

    public String getPublicKeyPem() {
        return keyProvider.getPublicKeyPem();
    }

    public String getPrivateKeyPem() {
        return keyProvider.getPrivateKeyPem();
    }
}
