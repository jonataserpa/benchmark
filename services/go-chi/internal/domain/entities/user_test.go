package entities_test

import (
	"testing"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	"github.com/stretchr/testify/assert"
)

func baseParams() entities.CreateUserParams {
	return entities.CreateUserParams{
		Name:          "João Silva",
		CPF:           "52998224725",
		BirthDate:     time.Date(1990, 5, 15, 0, 0, 0, 0, time.UTC),
		Gender:        entities.GenderMale,
		MaritalStatus: entities.MaritalStatusSingle,
		Email:         "joao@example.com",
		PasswordHash:  "hash",
		Role:          entities.RoleUser,
	}
}

func TestUser_CreateWithDefaults(t *testing.T) {
	user := entities.NewUser(baseParams())
	assert.NotEmpty(t, user.ID)
	assert.Equal(t, "João Silva", user.Name)
	assert.Equal(t, 0, user.FailedLogins)
}

func TestUser_AdminCanAccessAnyUser(t *testing.T) {
	user := entities.NewUser(baseParams())
	assert.True(t, user.CanBeAccessedBy("other-id", entities.RoleAdmin))
}

func TestUser_OwnerCanAccessOwnRecord(t *testing.T) {
	user := entities.NewUser(baseParams())
	assert.True(t, user.CanBeAccessedBy(user.ID, entities.RoleUser))
}

func TestUser_DenyOtherUsersAccess(t *testing.T) {
	user := entities.NewUser(baseParams())
	assert.False(t, user.CanBeAccessedBy("other-id", entities.RoleUser))
}

func TestUser_AdminCanModifyAnyUser(t *testing.T) {
	user := entities.NewUser(baseParams())
	assert.True(t, user.CanBeModifiedBy("other-id", entities.RoleAdmin))
}

func TestUser_NotLockedByDefault(t *testing.T) {
	user := entities.NewUser(baseParams())
	assert.False(t, user.IsLocked())
}
