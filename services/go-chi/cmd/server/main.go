package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/benchmark/go-chi/internal/application/auth"
	"github.com/benchmark/go-chi/internal/application/user"
	authinfra "github.com/benchmark/go-chi/internal/infrastructure/auth"
	"github.com/benchmark/go-chi/internal/infrastructure/config"
	"github.com/benchmark/go-chi/internal/infrastructure/database"
	"github.com/benchmark/go-chi/internal/infrastructure/logging"
	"github.com/benchmark/go-chi/internal/presentation/handlers"
	"github.com/benchmark/go-chi/internal/presentation/router"
	"github.com/go-playground/validator/v10"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config error: %v", err)
	}

	logger := logging.New(cfg.ServiceName)

	migrationsPath := os.Getenv("MIGRATIONS_PATH")
	if migrationsPath == "" {
		migrationsPath = "migrations"
	}
	if err := database.RunMigrations(cfg.DatabaseURL, migrationsPath); err != nil {
		logger.Error("migrations_failed", logging.Context{"error": err.Error()})
		os.Exit(1)
	}

	db, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		logger.Error("database_connection_failed", logging.Context{"error": err.Error()})
		os.Exit(1)
	}

	passwordHasher := authinfra.NewBcryptHasher(cfg.BcryptRounds)
	tokenService, err := authinfra.NewJWTService(cfg.JWTPrivateKey, cfg.JWTPublicKey, cfg.JWTAccessExpiresIn)
	if err != nil {
		logger.Error("jwt_init_failed", logging.Context{"error": err.Error()})
		os.Exit(1)
	}

	userRepo := database.NewGormUserRepository(db)
	refreshTokenRepo := database.NewGormRefreshTokenRepository(db)

	h := &handlers.Handlers{
		ServiceName:       cfg.ServiceName,
		Logger:            logger,
		Validator:         validator.New(),
		LoginUseCase:      auth.NewLoginUseCase(userRepo, refreshTokenRepo, passwordHasher, tokenService, cfg.JWTAccessExpiresIn, cfg.JWTRefreshExpiresIn),
		RefreshUseCase:    auth.NewRefreshTokenUseCase(userRepo, refreshTokenRepo, tokenService, cfg.JWTAccessExpiresIn, cfg.JWTRefreshExpiresIn),
		CreateUserUseCase: user.NewCreateUserUseCase(userRepo, passwordHasher),
		GetUserUseCase:    auth.NewGetUserUseCase(userRepo),
		ListUsersUseCase:  auth.NewListUsersUseCase(userRepo),
		UpdateUserUseCase: auth.NewUpdateUserUseCase(userRepo),
		DeleteUserUseCase: auth.NewDeleteUserUseCase(userRepo),
	}

	r := router.New(router.Config{
		ServiceName:       cfg.ServiceName,
		APIKey:            cfg.APIKey,
		CORSOrigin:        cfg.CORSOrigin,
		RateLimitMax:      cfg.RateLimitMax,
		RateLimitWindowMs: cfg.RateLimitWindowMs,
		Logger:            logger,
		TokenService:      tokenService,
		Handlers:          h,
	})

	addr := fmt.Sprintf("0.0.0.0:%d", cfg.Port)
	server := &http.Server{
		Addr:              addr,
		Handler:           r,
		ReadHeaderTimeout: 10 * time.Second,
	}

	logger.Info("server_started", logging.Context{"port": cfg.Port})
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		logger.Error("server_error", logging.Context{"error": err.Error()})
		os.Exit(1)
	}
}
