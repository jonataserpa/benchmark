package database

import (
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
)

type Gender string

type MaritalStatus string

type Role string

type UserModel struct {
	ID            string         `gorm:"column:id;type:uuid;primaryKey"`
	Name          string         `gorm:"column:name;type:varchar(120)"`
	CPF           string         `gorm:"column:cpf;type:varchar(11);uniqueIndex"`
	BirthDate     time.Time      `gorm:"column:birthDate;type:date"`
	Gender        Gender         `gorm:"column:gender;type:\"Gender\""`
	MaritalStatus MaritalStatus  `gorm:"column:maritalStatus;type:\"MaritalStatus\""`
	Email         string         `gorm:"column:email;type:varchar(255);uniqueIndex"`
	Phone         *string        `gorm:"column:phone;type:varchar(20)"`
	PasswordHash  string         `gorm:"column:password_hash;type:varchar(255)"`
	Role          Role           `gorm:"column:role;type:\"Role\""`
	FailedLogins  int            `gorm:"column:failed_logins;default:0"`
	LockedUntil   *time.Time     `gorm:"column:locked_until"`
	CreatedAt     time.Time      `gorm:"column:created_at;autoCreateTime"`
	UpdatedAt     time.Time      `gorm:"column:updated_at;autoUpdateTime"`
}

func (UserModel) TableName() string {
	return "users"
}

type RefreshTokenModel struct {
	ID        string    `gorm:"column:id;type:uuid;primaryKey"`
	Token     string    `gorm:"column:token;type:varchar(512);uniqueIndex"`
	UserID    string    `gorm:"column:user_id;type:uuid"`
	ExpiresAt time.Time `gorm:"column:expires_at"`
	CreatedAt time.Time `gorm:"column:created_at;autoCreateTime"`
}

func (RefreshTokenModel) TableName() string {
	return "refresh_tokens"
}

func toDomain(m *UserModel) *entities.User {
	return &entities.User{
		ID:            m.ID,
		Name:          m.Name,
		CPF:           m.CPF,
		BirthDate:     m.BirthDate,
		Gender:        entities.Gender(m.Gender),
		MaritalStatus: entities.MaritalStatus(m.MaritalStatus),
		Email:         m.Email,
		Phone:         m.Phone,
		PasswordHash:  m.PasswordHash,
		Role:          entities.Role(m.Role),
		FailedLogins:  m.FailedLogins,
		LockedUntil:   m.LockedUntil,
		CreatedAt:     m.CreatedAt,
		UpdatedAt:     m.UpdatedAt,
	}
}
