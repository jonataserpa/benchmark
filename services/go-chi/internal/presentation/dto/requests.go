package dto

import "github.com/benchmark/go-chi/internal/domain/entities"

type LoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required,min=8"`
}

type RefreshRequest struct {
	RefreshToken string `json:"refreshToken" validate:"required"`
}

type CreateUserRequest struct {
	Name          string               `json:"name" validate:"required,min=2,max=120"`
	CPF           string               `json:"cpf" validate:"required,len=11,numeric"`
	BirthDate     string               `json:"birthDate" validate:"required,datetime=2006-01-02"`
	Gender        entities.Gender      `json:"gender" validate:"required,oneof=MALE FEMALE OTHER NOT_INFORMED"`
	MaritalStatus entities.MaritalStatus `json:"maritalStatus" validate:"required,oneof=SINGLE MARRIED DIVORCED WIDOWED OTHER"`
	Email         string               `json:"email" validate:"required,email"`
	Phone         *string              `json:"phone,omitempty" validate:"omitempty,e164"`
	Password      string               `json:"password" validate:"required,min=8"`
	Role          entities.Role        `json:"role,omitempty" validate:"omitempty,oneof=ADMIN OPERATOR USER"`
}

type UpdateUserRequest struct {
	Name          *string               `json:"name,omitempty" validate:"omitempty,min=2,max=120"`
	BirthDate     *string               `json:"birthDate,omitempty" validate:"omitempty,datetime=2006-01-02"`
	Gender        *entities.Gender      `json:"gender,omitempty" validate:"omitempty,oneof=MALE FEMALE OTHER NOT_INFORMED"`
	MaritalStatus *entities.MaritalStatus `json:"maritalStatus,omitempty" validate:"omitempty,oneof=SINGLE MARRIED DIVORCED WIDOWED OTHER"`
	Email         *string               `json:"email,omitempty" validate:"omitempty,email"`
	Phone         *string               `json:"phone,omitempty" validate:"omitempty,e164"`
}

type PaginationQuery struct {
	Page  int `json:"page" validate:"omitempty,min=1"`
	Limit int `json:"limit" validate:"omitempty,min=1,max=100"`
}

type ErrorDetail struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

type ErrorResponse struct {
	Error   string        `json:"error"`
	Message string        `json:"message"`
	Details []ErrorDetail `json:"details,omitempty"`
}

type HealthResponse struct {
	Status    string `json:"status"`
	Service   string `json:"service"`
	Timestamp string `json:"timestamp"`
}

type UserListResponse struct {
	Data       []entities.UserResponse `json:"data"`
	Pagination interface{}             `json:"pagination"`
}
