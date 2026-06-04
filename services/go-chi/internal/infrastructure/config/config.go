package config

import (
	"fmt"
	"os"
	"strconv"
)

type Config struct {
	Port               int
	ServiceName        string
	DatabaseURL        string
	APIKey             string
	JWTPrivateKey      string
	JWTPublicKey       string
	JWTAccessExpiresIn int
	JWTRefreshExpiresIn int
	BcryptRounds       int
	CORSOrigin         string
	RateLimitMax       int
	RateLimitWindowMs  int
	AdminEmail         string
	AdminPassword      string
}

func requireEnv(key string) (string, error) {
	value := os.Getenv(key)
	if value == "" {
		return "", fmt.Errorf("missing required environment variable: %s", key)
	}
	return value, nil
}

func getEnv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}
	return parsed
}

func Load() (*Config, error) {
	databaseURL, err := requireEnv("DATABASE_URL")
	if err != nil {
		return nil, err
	}
	apiKey, err := requireEnv("API_KEY")
	if err != nil {
		return nil, err
	}

	return &Config{
		Port:                getEnvInt("PORT", 3003),
		ServiceName:         getEnv("SERVICE_NAME", "go-chi"),
		DatabaseURL:         databaseURL,
		APIKey:              apiKey,
		JWTPrivateKey:       os.Getenv("JWT_PRIVATE_KEY"),
		JWTPublicKey:        os.Getenv("JWT_PUBLIC_KEY"),
		JWTAccessExpiresIn:  getEnvInt("JWT_ACCESS_EXPIRES_IN", 900),
		JWTRefreshExpiresIn: getEnvInt("JWT_REFRESH_EXPIRES_IN", 604800),
		BcryptRounds:        getEnvInt("BCRYPT_ROUNDS", 12),
		CORSOrigin:          getEnv("CORS_ORIGIN", "http://localhost:3000"),
		RateLimitMax:        getEnvInt("RATE_LIMIT_MAX", 100),
		RateLimitWindowMs:   getEnvInt("RATE_LIMIT_WINDOW_MS", 60000),
		AdminEmail:          getEnv("ADMIN_EMAIL", "admin@benchmark.local"),
		AdminPassword:       getEnv("ADMIN_PASSWORD", "Admin@123456"),
	}, nil
}
