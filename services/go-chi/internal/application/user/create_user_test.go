package user_test

import (
	"testing"
	"time"

	"github.com/benchmark/go-chi/internal/application/user"
	"github.com/benchmark/go-chi/internal/domain/entities"
	domainerrors "github.com/benchmark/go-chi/internal/domain/errors"
	"github.com/benchmark/go-chi/internal/domain/repositories"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

type mockUserRepo struct {
	createFn              func(data repositories.CreateUserData) (*entities.User, error)
	findByEmailFn         func(email string) (*entities.User, error)
	findByCPFFn           func(cpf string) (*entities.User, error)
	incrementFailedLogins func(id string) (*entities.User, error)
}

func (m *mockUserRepo) Create(data repositories.CreateUserData) (*entities.User, error) {
	if m.createFn != nil {
		return m.createFn(data)
	}
	return nil, nil
}

func (m *mockUserRepo) FindByID(string) (*entities.User, error) { return nil, nil }
func (m *mockUserRepo) FindByEmail(email string) (*entities.User, error) {
	if m.findByEmailFn != nil {
		return m.findByEmailFn(email)
	}
	return nil, nil
}
func (m *mockUserRepo) FindByCPF(cpf string) (*entities.User, error) {
	if m.findByCPFFn != nil {
		return m.findByCPFFn(cpf)
	}
	return nil, nil
}
func (m *mockUserRepo) FindAll(repositories.PaginationParams) (*repositories.PaginatedResult, error) {
	return nil, nil
}
func (m *mockUserRepo) Update(string, repositories.UpdateUserData) (*entities.User, error) {
	return nil, nil
}
func (m *mockUserRepo) Delete(string) error { return nil }
func (m *mockUserRepo) IncrementFailedLogins(id string) (*entities.User, error) {
	if m.incrementFailedLogins != nil {
		return m.incrementFailedLogins(id)
	}
	return nil, nil
}
func (m *mockUserRepo) ResetFailedLogins(string) error { return nil }
func (m *mockUserRepo) LockAccount(string, time.Time) error { return nil }

type mockHasher struct{}

func (mockHasher) Hash(string) (string, error) { return "hashed", nil }
func (mockHasher) Compare(string, string) (bool, error) { return true, nil }

func TestCreateUserUseCase_CreateWithValidData(t *testing.T) {
	var created bool
	repo := &mockUserRepo{
		createFn: func(data repositories.CreateUserData) (*entities.User, error) {
			created = true
			return entities.NewUser(entities.CreateUserParams{
				Name:          data.Name,
				CPF:           data.CPF,
				BirthDate:     data.BirthDate,
				Gender:        data.Gender,
				MaritalStatus: data.MaritalStatus,
				Email:         data.Email,
				PasswordHash:  data.PasswordHash,
				Role:          data.Role,
			}), nil
		},
	}
	uc := user.NewCreateUserUseCase(repo, mockHasher{})

	result, err := uc.Execute(user.CreateUserInput{
		Name:          "Maria",
		CPF:           "52998224725",
		BirthDate:     "1990-01-01",
		Gender:        entities.GenderFemale,
		MaritalStatus: entities.MaritalStatusSingle,
		Email:         "maria@test.com",
		Password:      "password123",
	})

	require.NoError(t, err)
	assert.Equal(t, "maria@test.com", result.Email)
	assert.True(t, created)
}

func TestCreateUserUseCase_RejectUnderageUser(t *testing.T) {
	uc := user.NewCreateUserUseCase(&mockUserRepo{}, mockHasher{})

	_, err := uc.Execute(user.CreateUserInput{
		Name:          "Minor",
		CPF:           "52998224725",
		BirthDate:     "2010-01-01",
		Gender:        entities.GenderMale,
		MaritalStatus: entities.MaritalStatusSingle,
		Email:         "minor@test.com",
		Password:      "password123",
	})

	require.Error(t, err)
	var domainErr *domainerrors.DomainError
	require.ErrorAs(t, err, &domainErr)
	assert.Equal(t, "VALIDATION_ERROR", domainErr.Code)
}

func TestCreateUserUseCase_RejectDuplicateCPF(t *testing.T) {
	repo := &mockUserRepo{
		findByCPFFn: func(string) (*entities.User, error) {
			return entities.NewUser(entities.CreateUserParams{
				Name:          "Existing",
				CPF:           "52998224725",
				BirthDate:     time.Date(1990, 1, 1, 0, 0, 0, 0, time.UTC),
				Gender:        entities.GenderMale,
				MaritalStatus: entities.MaritalStatusSingle,
				Email:         "existing@test.com",
				PasswordHash:  "hash",
				Role:          entities.RoleUser,
			}), nil
		},
	}
	uc := user.NewCreateUserUseCase(repo, mockHasher{})

	_, err := uc.Execute(user.CreateUserInput{
		Name:          "New",
		CPF:           "52998224725",
		BirthDate:     "1990-01-01",
		Gender:        entities.GenderMale,
		MaritalStatus: entities.MaritalStatusSingle,
		Email:         "new@test.com",
		Password:      "password123",
	})

	require.Error(t, err)
	assert.Contains(t, err.Error(), "CPF já cadastrado")
}
