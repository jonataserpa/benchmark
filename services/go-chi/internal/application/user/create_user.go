package user

import (
	"strings"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	domainerrors "github.com/benchmark/go-chi/internal/domain/errors"
	"github.com/benchmark/go-chi/internal/domain/repositories"
	"github.com/benchmark/go-chi/internal/domain/valueobjects"
)

type CreateUserInput struct {
	Name          string
	CPF           string
	BirthDate     string
	Gender        entities.Gender
	MaritalStatus entities.MaritalStatus
	Email         string
	Phone         *string
	Password      string
	Role          entities.Role
}

type CreateUserUseCase struct {
	userRepo       repositories.UserRepository
	passwordHasher repositories.PasswordHasher
}

func NewCreateUserUseCase(userRepo repositories.UserRepository, passwordHasher repositories.PasswordHasher) *CreateUserUseCase {
	return &CreateUserUseCase{
		userRepo:       userRepo,
		passwordHasher: passwordHasher,
	}
}

func (uc *CreateUserUseCase) Execute(input CreateUserInput) (*entities.User, error) {
	cpf, err := valueobjects.NewCPF(input.CPF)
	if err != nil {
		return nil, err
	}

	if err := validateAge(input.BirthDate); err != nil {
		return nil, err
	}

	existingCPF, err := uc.userRepo.FindByCPF(cpf.Value())
	if err != nil {
		return nil, err
	}
	if existingCPF != nil {
		return nil, domainerrors.New("CONFLICT", "CPF já cadastrado")
	}

	existingEmail, err := uc.userRepo.FindByEmail(strings.ToLower(input.Email))
	if err != nil {
		return nil, err
	}
	if existingEmail != nil {
		return nil, domainerrors.New("CONFLICT", "Email já cadastrado")
	}

	passwordHash, err := uc.passwordHasher.Hash(input.Password)
	if err != nil {
		return nil, err
	}

	role := input.Role
	if role == "" {
		role = entities.RoleUser
	}

	birthDate, _ := time.Parse("2006-01-02", input.BirthDate)

	return uc.userRepo.Create(repositories.CreateUserData{
		Name:          input.Name,
		CPF:           cpf.Value(),
		BirthDate:     birthDate,
		Gender:        input.Gender,
		MaritalStatus: input.MaritalStatus,
		Email:         input.Email,
		Phone:         input.Phone,
		PasswordHash:  passwordHash,
		Role:          role,
	})
}

func validateAge(birthDate string) error {
	birth, err := time.Parse("2006-01-02", birthDate)
	if err != nil {
		return domainerrors.New("VALIDATION_ERROR", "Data de nascimento inválida")
	}
	today := time.Now().UTC()
	age := today.Year() - birth.Year()
	if today.Month() < birth.Month() || (today.Month() == birth.Month() && today.Day() < birth.Day()) {
		age--
	}
	if age < 18 {
		return domainerrors.New("VALIDATION_ERROR", "Usuário deve ter pelo menos 18 anos")
	}
	return nil
}
