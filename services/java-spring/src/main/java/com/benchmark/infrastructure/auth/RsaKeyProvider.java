package com.benchmark.infrastructure.auth;

import com.benchmark.infrastructure.config.AppProperties;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;

import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

@Component
public class RsaKeyProvider {

    private final String privateKeyPemConfig;
    private final String publicKeyPemConfig;

    private RSAPrivateKey privateKey;
    private RSAPublicKey publicKey;
    private String privateKeyPem;
    private String publicKeyPem;

    public RsaKeyProvider(AppProperties properties) {
        this(properties.jwt().privateKey(), properties.jwt().publicKey());
    }

    RsaKeyProvider(String privateKeyPemConfig, String publicKeyPemConfig) {
        this.privateKeyPemConfig = privateKeyPemConfig;
        this.publicKeyPemConfig = publicKeyPemConfig;
    }

    @PostConstruct
    void init() {
        if (isBlank(privateKeyPemConfig) || isBlank(publicKeyPemConfig)) {
            generateKeyPair();
        } else {
            this.privateKeyPem = normalizePem(privateKeyPemConfig);
            this.publicKeyPem = normalizePem(publicKeyPemConfig);
            this.privateKey = parsePrivateKey(this.privateKeyPem);
            this.publicKey = parsePublicKey(this.publicKeyPem);
        }
    }

    private void generateKeyPair() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair keyPair = generator.generateKeyPair();
            this.privateKey = (RSAPrivateKey) keyPair.getPrivate();
            this.publicKey = (RSAPublicKey) keyPair.getPublic();
            this.privateKeyPem = toPem("PRIVATE KEY", privateKey.getEncoded(), "RSA");
            this.publicKeyPem = toPem("PUBLIC KEY", publicKey.getEncoded(), "RSA");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Failed to generate RSA key pair", e);
        }
    }

    private String toPem(String label, byte[] encoded, String algorithm) {
        String base64 = Base64.getMimeEncoder(64, new byte[]{'\n'}).encodeToString(encoded);
        return "-----BEGIN " + label + "-----\n" + base64 + "\n-----END " + label + "-----";
    }

    private RSAPrivateKey parsePrivateKey(String pem) {
        try {
            byte[] decoded = decodePem(pem);
            PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(decoded);
            return (RSAPrivateKey) KeyFactory.getInstance("RSA").generatePrivate(spec);
        } catch (Exception e) {
            throw new IllegalStateException("Invalid JWT private key", e);
        }
    }

    private RSAPublicKey parsePublicKey(String pem) {
        try {
            byte[] decoded = decodePem(pem);
            X509EncodedKeySpec spec = new X509EncodedKeySpec(decoded);
            return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(spec);
        } catch (Exception e) {
            throw new IllegalStateException("Invalid JWT public key", e);
        }
    }

    private byte[] decodePem(String pem) {
        String normalized = pem
                .replace("-----BEGIN PRIVATE KEY-----", "")
                .replace("-----END PRIVATE KEY-----", "")
                .replace("-----BEGIN PUBLIC KEY-----", "")
                .replace("-----END PUBLIC KEY-----", "")
                .replaceAll("\\s", "");
        return Base64.getDecoder().decode(normalized);
    }

    private String normalizePem(String pem) {
        return pem.replace("\\n", "\n");
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public RSAPrivateKey getPrivateKey() {
        return privateKey;
    }

    public RSAPublicKey getPublicKey() {
        return publicKey;
    }

    public String getPrivateKeyPem() {
        return privateKeyPem;
    }

    public String getPublicKeyPem() {
        return publicKeyPem;
    }
}
