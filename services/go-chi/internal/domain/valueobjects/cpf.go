package valueobjects

import (
	"regexp"
	"strconv"
	"strings"

	domainerrors "github.com/benchmark/go-chi/internal/domain/errors"
)

var nonDigits = regexp.MustCompile(`\D`)

type CPF struct {
	value string
}

func NewCPF(raw string) (*CPF, error) {
	digits := nonDigits.ReplaceAllString(raw, "")
	if len(digits) != 11 {
		return nil, domainerrors.New("INVALID_CPF", "CPF deve conter 11 dígitos")
	}
	if repeatedDigits(digits) {
		return nil, domainerrors.New("INVALID_CPF", "CPF inválido")
	}
	if !validateCheckDigits(digits) {
		return nil, domainerrors.New("INVALID_CPF", "CPF inválido")
	}
	return &CPF{value: digits}, nil
}

func repeatedDigits(digits string) bool {
	allSame := true
	for i := 1; i < len(digits); i++ {
		if digits[i] != digits[0] {
			allSame = false
			break
		}
	}
	return allSame
}

func validateCheckDigits(digits string) bool {
	sum := 0
	for i := 0; i < 9; i++ {
		n, _ := strconv.Atoi(string(digits[i]))
		sum += n * (10 - i)
	}
	remainder := (sum * 10) % 11
	if remainder == 10 {
		remainder = 0
	}
	check9, _ := strconv.Atoi(string(digits[9]))
	if remainder != check9 {
		return false
	}

	sum = 0
	for i := 0; i < 10; i++ {
		n, _ := strconv.Atoi(string(digits[i]))
		sum += n * (11 - i)
	}
	remainder = (sum * 10) % 11
	if remainder == 10 {
		remainder = 0
	}
	check10, _ := strconv.Atoi(string(digits[10]))
	return remainder == check10
}

func (c *CPF) Value() string {
	return c.value
}

func (c *CPF) Masked() string {
	if len(c.value) < 11 {
		return strings.Repeat("*", 11)
	}
	return "***.***." + c.value[6:9] + "-**"
}
