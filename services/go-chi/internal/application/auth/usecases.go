package auth

import (
	"strings"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	domainerrors "github.com/benchmark/go-chi/internal/domain/errors"
	"github.com/benchmark/go-chi/internal/domain/repositories"
)

const (
	maxFailedLogins = 5
	lockoutMinutes  = 15
)

type LoginInput struct {
	Email    string
	Password string
}

type TokenOutput struct {
	AccessToken  string `json:"accessToken"`
	RefreshToken string `json:"refreshToken"`
	ExpiresIn    int    `json:"expiresIn"`
}

type LoginUseCase struct {
	userRepo         repositories.UserRepository
	refreshTokenRepo repositories.RefreshTokenRepository
	passwordHasher   repositories.PasswordHasher
	tokenService     repositories.TokenService
	accessExpiresIn  int
	refreshExpiresIn int
}

func NewLoginUseCase(
	userRepo repositories.UserRepository,
	refreshTokenRepo repositories.RefreshTokenRepository,
	passwordHasher repositories.PasswordHasher,
	tokenService repositories.TokenService,
	accessExpiresIn, refreshExpiresIn int,
) *LoginUseCase {
	return &LoginUseCase{
		userRepo:         userRepo,
		refreshTokenRepo: refreshTokenRepo,
		passwordHasher:   passwordHasher,
		tokenService:     tokenService,
		accessExpiresIn:  accessExpiresIn,
		refreshExpiresIn: refreshExpiresIn,
	}
}

func (uc *LoginUseCase) Execute(input LoginInput) (*TokenOutput, error) {
	user, err := uc.userRepo.FindByEmail(strings.ToLower(input.Email))
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, domainerrors.New("UNAUTHORIZED", "Credenciais inválidas")
	}

	if user.IsLocked() {
		return nil, domainerrors.New("UNAUTHORIZED", "Conta bloqueada temporariamente")
	}

	valid, err := uc.passwordHasher.Compare(input.Password, user.PasswordHash)
	if err != nil {
		return nil, err
	}
	if !valid {
		updated, incErr := uc.userRepo.IncrementFailedLogins(user.ID)
		if incErr != nil {
			return nil, incErr
		}
		if updated.FailedLogins >= maxFailedLogins {
			until := time.Now().UTC().Add(lockoutMinutes * time.Minute)
			if lockErr := uc.userRepo.LockAccount(user.ID, until); lockErr != nil {
				return nil, lockErr
			}
		}
		return nil, domainerrors.New("UNAUTHORIZED", "Credenciais inválidas")
	}

	if err := uc.userRepo.ResetFailedLogins(user.ID); err != nil {
		return nil, err
	}

	return uc.issueTokens(user)
}

func (uc *LoginUseCase) issueTokens(user *entities.User) (*TokenOutput, error) {
	accessToken, err := uc.tokenService.GenerateAccessToken(repositories.TokenPayload{
		Sub:   user.ID,
		Email: user.Email,
		Role:  user.Role,
	})
	if err != nil {
		return nil, err
	}

	refreshToken, err := uc.tokenService.GenerateRefreshToken()
	if err != nil {
		return nil, err
	}

	expiresAt := time.Now().UTC().Add(time.Duration(uc.refreshExpiresIn) * time.Second)
	if err := uc.refreshTokenRepo.Create(user.ID, refreshToken, expiresAt); err != nil {
		return nil, err
	}

	return &TokenOutput{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		ExpiresIn:    uc.accessExpiresIn,
	}, nil
}

type RefreshTokenUseCase struct {
	userRepo         repositories.UserRepository
	refreshTokenRepo repositories.RefreshTokenRepository
	tokenService     repositories.TokenService
	accessExpiresIn  int
	refreshExpiresIn int
}

func NewRefreshTokenUseCase(
	userRepo repositories.UserRepository,
	refreshTokenRepo repositories.RefreshTokenRepository,
	tokenService repositories.TokenService,
	accessExpiresIn, refreshExpiresIn int,
) *RefreshTokenUseCase {
	return &RefreshTokenUseCase{
		userRepo:         userRepo,
		refreshTokenRepo: refreshTokenRepo,
		tokenService:     tokenService,
		accessExpiresIn:  accessExpiresIn,
		refreshExpiresIn: refreshExpiresIn,
	}
}

func (uc *RefreshTokenUseCase) Execute(refreshToken string) (*TokenOutput, error) {
	userID, expiresAt, err := uc.refreshTokenRepo.FindByToken(refreshToken)
	if err != nil {
		return nil, err
	}
	if userID == "" || expiresAt.Before(time.Now().UTC()) {
		return nil, domainerrors.New("UNAUTHORIZED", "Refresh token inválido ou expirado")
	}

	user, err := uc.userRepo.FindByID(userID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, domainerrors.New("UNAUTHORIZED", "Usuário não encontrado")
	}

	if err := uc.refreshTokenRepo.DeleteByToken(refreshToken); err != nil {
		return nil, err
	}

	loginUC := &LoginUseCase{
		userRepo:         uc.userRepo,
		refreshTokenRepo: uc.refreshTokenRepo,
		tokenService:     uc.tokenService,
		accessExpiresIn:  uc.accessExpiresIn,
		refreshExpiresIn: uc.refreshExpiresIn,
	}
	return loginUC.issueTokens(user)
}

type GetUserUseCase struct {
	userRepo repositories.UserRepository
}

func NewGetUserUseCase(userRepo repositories.UserRepository) *GetUserUseCase {
	return &GetUserUseCase{userRepo: userRepo}
}

func (uc *GetUserUseCase) Execute(id, requesterID string, requesterRole entities.Role) (*entities.User, error) {
	user, err := uc.userRepo.FindByID(id)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, domainerrors.New("NOT_FOUND", "Usuário não encontrado")
	}
	if !user.CanBeAccessedBy(requesterID, requesterRole) {
		return nil, domainerrors.New("FORBIDDEN", "Acesso negado")
	}
	return user, nil
}

type ListUsersUseCase struct {
	userRepo repositories.UserRepository
}

func NewListUsersUseCase(userRepo repositories.UserRepository) *ListUsersUseCase {
	return &ListUsersUseCase{userRepo: userRepo}
}

func (uc *ListUsersUseCase) Execute(page, limit int) (*repositories.PaginatedResult, error) {
	return uc.userRepo.FindAll(repositories.PaginationParams{Page: page, Limit: limit})
}

type UpdateUserInput struct {
	Name          *string
	BirthDate     *string
	Gender        *entities.Gender
	MaritalStatus *entities.MaritalStatus
	Email         *string
	Phone         **string
}

type UpdateUserUseCase struct {
	userRepo repositories.UserRepository
}

func NewUpdateUserUseCase(userRepo repositories.UserRepository) *UpdateUserUseCase {
	return &UpdateUserUseCase{userRepo: userRepo}
}

func (uc *UpdateUserUseCase) Execute(id string, input UpdateUserInput, requesterID string, requesterRole entities.Role) (*entities.User, error) {
	user, err := uc.userRepo.FindByID(id)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, domainerrors.New("NOT_FOUND", "Usuário não encontrado")
	}
	if !user.CanBeModifiedBy(requesterID, requesterRole) {
		return nil, domainerrors.New("FORBIDDEN", "Acesso negado")
	}

	if input.Email != nil && strings.ToLower(*input.Email) != user.Email {
		existing, findErr := uc.userRepo.FindByEmail(strings.ToLower(*input.Email))
		if findErr != nil {
			return nil, findErr
		}
		if existing != nil {
			return nil, domainerrors.New("CONFLICT", "Email já cadastrado")
		}
	}

	data := repositories.UpdateUserData{
		Name:          input.Name,
		Gender:        input.Gender,
		MaritalStatus: input.MaritalStatus,
		Email:         input.Email,
		Phone:         input.Phone,
	}

	if input.BirthDate != nil {
		parsed, parseErr := time.Parse("2006-01-02", *input.BirthDate)
		if parseErr != nil {
			return nil, domainerrors.New("VALIDATION_ERROR", "Data de nascimento inválida")
		}
		data.BirthDate = &parsed
	}

	return uc.userRepo.Update(id, data)
}

type DeleteUserUseCase struct {
	userRepo repositories.UserRepository
}

func NewDeleteUserUseCase(userRepo repositories.UserRepository) *DeleteUserUseCase {
	return &DeleteUserUseCase{userRepo: userRepo}
}

func (uc *DeleteUserUseCase) Execute(id string) error {
	user, err := uc.userRepo.FindByID(id)
	if err != nil {
		return err
	}
	if user == nil {
		return domainerrors.New("NOT_FOUND", "Usuário não encontrado")
	}
	return uc.userRepo.Delete(id)
}
