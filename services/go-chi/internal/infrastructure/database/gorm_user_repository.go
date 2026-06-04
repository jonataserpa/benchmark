package database

import (
	"errors"
	"math"
	"strings"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	"github.com/benchmark/go-chi/internal/domain/repositories"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type GormUserRepository struct {
	db *gorm.DB
}

func NewGormUserRepository(db *gorm.DB) *GormUserRepository {
	return &GormUserRepository{db: db}
}

func (r *GormUserRepository) Create(data repositories.CreateUserData) (*entities.User, error) {
	role := data.Role
	if role == "" {
		role = entities.RoleUser
	}
	model := UserModel{
		ID:            uuid.New().String(),
		Name:          strings.TrimSpace(data.Name),
		CPF:           data.CPF,
		BirthDate:     data.BirthDate,
		Gender:        Gender(data.Gender),
		MaritalStatus: MaritalStatus(data.MaritalStatus),
		Email:         strings.ToLower(data.Email),
		Phone:         data.Phone,
		PasswordHash:  data.PasswordHash,
		Role:          Role(role),
		FailedLogins:  0,
	}
	if err := r.db.Create(&model).Error; err != nil {
		return nil, err
	}
	return toDomain(&model), nil
}

func (r *GormUserRepository) FindByID(id string) (*entities.User, error) {
	var model UserModel
	err := r.db.First(&model, "id = ?", id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return toDomain(&model), nil
}

func (r *GormUserRepository) FindByEmail(email string) (*entities.User, error) {
	var model UserModel
	err := r.db.First(&model, "email = ?", strings.ToLower(email)).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return toDomain(&model), nil
}

func (r *GormUserRepository) FindByCPF(cpf string) (*entities.User, error) {
	var model UserModel
	err := r.db.First(&model, "cpf = ?", cpf).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return toDomain(&model), nil
}

func (r *GormUserRepository) FindAll(params repositories.PaginationParams) (*repositories.PaginatedResult, error) {
	var models []UserModel
	var total int64
	offset := (params.Page - 1) * params.Limit

	if err := r.db.Model(&UserModel{}).Count(&total).Error; err != nil {
		return nil, err
	}
	if err := r.db.Order("created_at DESC").Offset(offset).Limit(params.Limit).Find(&models).Error; err != nil {
		return nil, err
	}

	users := make([]*entities.User, len(models))
	for i := range models {
		users[i] = toDomain(&models[i])
	}

	totalPages := int(math.Ceil(float64(total) / float64(params.Limit)))
	if total == 0 {
		totalPages = 0
	}

	return &repositories.PaginatedResult{
		Data: users,
		Pagination: repositories.Pagination{
			Page:       params.Page,
			Limit:      params.Limit,
			Total:      int(total),
			TotalPages: totalPages,
		},
	}, nil
}

func (r *GormUserRepository) Update(id string, data repositories.UpdateUserData) (*entities.User, error) {
	updates := map[string]interface{}{}
	if data.Name != nil {
		updates["name"] = *data.Name
	}
	if data.BirthDate != nil {
		updates["birthDate"] = *data.BirthDate
	}
	if data.Gender != nil {
		updates["gender"] = string(*data.Gender)
	}
	if data.MaritalStatus != nil {
		updates["maritalStatus"] = string(*data.MaritalStatus)
	}
	if data.Email != nil {
		updates["email"] = strings.ToLower(*data.Email)
	}
	if data.Phone != nil {
		updates["phone"] = *data.Phone
	}

	if len(updates) > 0 {
		if err := r.db.Model(&UserModel{}).Where("id = ?", id).Updates(updates).Error; err != nil {
			return nil, err
		}
	}
	return r.FindByID(id)
}

func (r *GormUserRepository) Delete(id string) error {
	return r.db.Delete(&UserModel{}, "id = ?", id).Error
}

func (r *GormUserRepository) IncrementFailedLogins(id string) (*entities.User, error) {
	if err := r.db.Model(&UserModel{}).Where("id = ?", id).
		UpdateColumn("failed_logins", gorm.Expr("failed_logins + ?", 1)).Error; err != nil {
		return nil, err
	}
	return r.FindByID(id)
}

func (r *GormUserRepository) ResetFailedLogins(id string) error {
	return r.db.Model(&UserModel{}).Where("id = ?", id).Updates(map[string]interface{}{
		"failed_logins": 0,
		"locked_until":  nil,
	}).Error
}

func (r *GormUserRepository) LockAccount(id string, until time.Time) error {
	return r.db.Model(&UserModel{}).Where("id = ?", id).Update("locked_until", until).Error
}

type GormRefreshTokenRepository struct {
	db *gorm.DB
}

func NewGormRefreshTokenRepository(db *gorm.DB) *GormRefreshTokenRepository {
	return &GormRefreshTokenRepository{db: db}
}

func (r *GormRefreshTokenRepository) Create(userID, token string, expiresAt time.Time) error {
	model := RefreshTokenModel{
		ID:        uuid.New().String(),
		Token:     token,
		UserID:    userID,
		ExpiresAt: expiresAt,
	}
	return r.db.Create(&model).Error
}

func (r *GormRefreshTokenRepository) FindByToken(token string) (string, time.Time, error) {
	var model RefreshTokenModel
	err := r.db.First(&model, "token = ?", token).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return "", time.Time{}, nil
	}
	if err != nil {
		return "", time.Time{}, err
	}
	return model.UserID, model.ExpiresAt, nil
}

func (r *GormRefreshTokenRepository) DeleteByToken(token string) error {
	return r.db.Where("token = ?", token).Delete(&RefreshTokenModel{}).Error
}

func (r *GormRefreshTokenRepository) DeleteByUserID(userID string) error {
	return r.db.Where("user_id = ?", userID).Delete(&RefreshTokenModel{}).Error
}
