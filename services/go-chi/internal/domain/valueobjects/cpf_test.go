package valueobjects_test

import (
	"testing"

	domainerrors "github.com/benchmark/go-chi/internal/domain/errors"
	"github.com/benchmark/go-chi/internal/domain/valueobjects"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCPF_AcceptValidCPF(t *testing.T) {
	cpf, err := valueobjects.NewCPF("52998224725")
	require.NoError(t, err)
	assert.Equal(t, "52998224725", cpf.Value())
}

func TestCPF_AcceptFormattedCPF(t *testing.T) {
	cpf, err := valueobjects.NewCPF("529.982.247-25")
	require.NoError(t, err)
	assert.Equal(t, "52998224725", cpf.Value())
}

func TestCPF_RejectInvalidCheckDigits(t *testing.T) {
	_, err := valueobjects.NewCPF("12345678901")
	require.Error(t, err)
	var domainErr *domainerrors.DomainError
	require.ErrorAs(t, err, &domainErr)
	assert.Equal(t, "INVALID_CPF", domainErr.Code)
}

func TestCPF_RejectRepeatedDigits(t *testing.T) {
	_, err := valueobjects.NewCPF("11111111111")
	require.Error(t, err)
}

func TestCPF_RejectWrongLength(t *testing.T) {
	_, err := valueobjects.NewCPF("123456789")
	require.Error(t, err)
}

func TestCPF_MaskCPF(t *testing.T) {
	cpf, err := valueobjects.NewCPF("52998224725")
	require.NoError(t, err)
	assert.Equal(t, "***.***.247-**", cpf.Masked())
}
