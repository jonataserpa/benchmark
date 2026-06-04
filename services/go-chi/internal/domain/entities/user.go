package entities

import (
	"strings"
	"time"

	"github.com/google/uuid"
)

type Gender string

const (
	GenderMale         Gender = "MALE"
	GenderFemale       Gender = "FEMALE"
	GenderOther        Gender = "OTHER"
	GenderNotInformed  Gender = "NOT_INFORMED"
)

type MaritalStatus string

const (
	MaritalStatusSingle   MaritalStatus = "SINGLE"
	MaritalStatusMarried  MaritalStatus = "MARRIED"
	MaritalStatusDivorced MaritalStatus = "DIVORCED"
	MaritalStatusWidowed  MaritalStatus = "WIDOWED"
	MaritalStatusOther    MaritalStatus = "OTHER"
)

type Role string

const (
	RoleAdmin    Role = "ADMIN"
	RoleOperator Role = "OPERATOR"
	RoleUser     Role = "USER"
)

type User struct {
	ID            string
	Name          string
	CPF           string
	BirthDate     time.Time
	Gender        Gender
	MaritalStatus MaritalStatus
	Email         string
	Phone         *string
	PasswordHash  string
	Role          Role
	FailedLogins  int
	LockedUntil   *time.Time
	CreatedAt     time.Time
	UpdatedAt     time.Time
}

type CreateUserParams struct {
	Name          string
	CPF           string
	BirthDate     time.Time
	Gender        Gender
	MaritalStatus MaritalStatus
	Email         string
	Phone         *string
	PasswordHash  string
	Role          Role
	ID            string
}

func NewUser(params CreateUserParams) *User {
	now := time.Now().UTC()
	id := params.ID
	if id == "" {
		id = uuid.New().String()
	}
	role := params.Role
	if role == "" {
		role = RoleUser
	}
	return &User{
		ID:            id,
		Name:          strings.TrimSpace(params.Name),
		CPF:           params.CPF,
		BirthDate:     params.BirthDate,
		Gender:        params.Gender,
		MaritalStatus: params.MaritalStatus,
		Email:         strings.ToLower(params.Email),
		Phone:         params.Phone,
		PasswordHash:  params.PasswordHash,
		Role:          role,
		FailedLogins:  0,
		LockedUntil:   nil,
		CreatedAt:     now,
		UpdatedAt:     now,
	}
}

func (u *User) IsLocked() bool {
	if u.LockedUntil == nil {
		return false
	}
	return u.LockedUntil.After(time.Now().UTC())
}

func (u *User) CanBeAccessedBy(requesterID string, requesterRole Role) bool {
	if requesterRole == RoleAdmin || requesterRole == RoleOperator {
		return true
	}
	return requesterID == u.ID
}

func (u *User) CanBeModifiedBy(requesterID string, requesterRole Role) bool {
	if requesterRole == RoleAdmin {
		return true
	}
	return requesterID == u.ID
}

type UserResponse struct {
	ID            string        `json:"id"`
	Name          string        `json:"name"`
	CPF           string        `json:"cpf"`
	BirthDate     string        `json:"birthDate"`
	Gender        Gender        `json:"gender"`
	MaritalStatus MaritalStatus `json:"maritalStatus"`
	Email         string        `json:"email"`
	Phone         *string       `json:"phone,omitempty"`
	Role          Role          `json:"role"`
	CreatedAt     string        `json:"createdAt"`
	UpdatedAt     string        `json:"updatedAt"`
}

func (u *User) ToResponse() UserResponse {
	return UserResponse{
		ID:            u.ID,
		Name:          u.Name,
		CPF:           u.CPF,
		BirthDate:     u.BirthDate.Format("2006-01-02"),
		Gender:        u.Gender,
		MaritalStatus: u.MaritalStatus,
		Email:         u.Email,
		Phone:         u.Phone,
		Role:          u.Role,
		CreatedAt:     u.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:     u.UpdatedAt.UTC().Format(time.RFC3339),
	}
}
