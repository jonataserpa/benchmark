package main

import (
	"fmt"
	"log"
	"os"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	"github.com/benchmark/go-chi/internal/domain/repositories"
	authinfra "github.com/benchmark/go-chi/internal/infrastructure/auth"
	"github.com/benchmark/go-chi/internal/infrastructure/config"
	"github.com/benchmark/go-chi/internal/infrastructure/database"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config error: %v", err)
	}

	db, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database error: %v", err)
	}

	hasher := authinfra.NewBcryptHasher(cfg.BcryptRounds)
	tokenService, err := authinfra.NewJWTService(cfg.JWTPrivateKey, cfg.JWTPublicKey, cfg.JWTAccessExpiresIn)
	if err != nil {
		log.Fatalf("jwt error: %v", err)
	}

	userRepo := database.NewGormUserRepository(db)

	existing, err := userRepo.FindByEmail(cfg.AdminEmail)
	if err != nil {
		log.Fatalf("find admin error: %v", err)
	}

	if existing != nil {
		fmt.Println("Admin user already exists")
	} else {
		passwordHash, hashErr := hasher.Hash(cfg.AdminPassword)
		if hashErr != nil {
			log.Fatalf("hash error: %v", hashErr)
		}

		birthDate, _ := time.Parse("2006-01-02", "1990-01-01")
		_, createErr := userRepo.Create(repositories.CreateUserData{
			Name:          "Admin Benchmark",
			CPF:           "52998224725",
			BirthDate:     birthDate,
			Gender:        entities.GenderNotInformed,
			MaritalStatus: entities.MaritalStatusSingle,
			Email:         cfg.AdminEmail,
			PasswordHash:  passwordHash,
			Role:          entities.RoleAdmin,
		})
		if createErr != nil {
			log.Fatalf("create admin error: %v", createErr)
		}
		fmt.Println("Admin user created")
	}

	admin, err := userRepo.FindByEmail(cfg.AdminEmail)
	if err != nil {
		log.Fatalf("find admin error: %v", err)
	}
	if admin == nil {
		log.Fatal("admin user not found after seed")
	}

	accessToken, err := tokenService.GenerateAccessToken(repositories.TokenPayload{
		Sub:   admin.ID,
		Email: admin.Email,
		Role:  admin.Role,
	})
	if err != nil {
		log.Fatalf("token error: %v", err)
	}

	fmt.Println("\n=== Admin JWT (use for k6/tests) ===")
	fmt.Println(accessToken)
	fmt.Println("=====================================")

	os.Exit(0)
}
