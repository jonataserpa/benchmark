package repositories

import (
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
)

type CreateUserData struct {
	Name          string
	CPF           string
	BirthDate     time.Time
	Gender        entities.Gender
	MaritalStatus entities.MaritalStatus
	Email         string
	Phone         *string
	PasswordHash  string
	Role          entities.Role
}

type UpdateUserData struct {
	Name          *string
	BirthDate     *time.Time
	Gender        *entities.Gender
	MaritalStatus *entities.MaritalStatus
	Email         *string
	Phone         **string
}

type PaginationParams struct {
	Page  int
	Limit int
}

type PaginatedResult struct {
	Data       []*entities.User
	Pagination Pagination
}

type Pagination struct {
	Page       int `json:"page"`
	Limit      int `json:"limit"`
	Total      int `json:"total"`
	TotalPages int `json:"totalPages"`
}

type UserRepository interface {
	Create(data CreateUserData) (*entities.User, error)
	FindByID(id string) (*entities.User, error)
	FindByEmail(email string) (*entities.User, error)
	FindByCPF(cpf string) (*entities.User, error)
	FindAll(params PaginationParams) (*PaginatedResult, error)
	Update(id string, data UpdateUserData) (*entities.User, error)
	Delete(id string) error
	IncrementFailedLogins(id string) (*entities.User, error)
	ResetFailedLogins(id string) error
	LockAccount(id string, until time.Time) error
}

type RefreshTokenRepository interface {
	Create(userID, token string, expiresAt time.Time) error
	FindByToken(token string) (userID string, expiresAt time.Time, err error)
	DeleteByToken(token string) error
	DeleteByUserID(userID string) error
}

type PasswordHasher interface {
	Hash(password string) (string, error)
	Compare(password, hash string) (bool, error)
}

type TokenPayload struct {
	Sub   string
	Email string
	Role  entities.Role
}

type TokenService interface {
	GenerateAccessToken(payload TokenPayload) (string, error)
	GenerateRefreshToken() (string, error)
	VerifyAccessToken(token string) (*TokenPayload, error)
}
