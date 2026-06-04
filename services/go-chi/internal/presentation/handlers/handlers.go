package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/benchmark/go-chi/internal/application/auth"
	"github.com/benchmark/go-chi/internal/application/user"
	"github.com/benchmark/go-chi/internal/domain/entities"
	"github.com/benchmark/go-chi/internal/infrastructure/logging"
	"github.com/benchmark/go-chi/internal/presentation/dto"
	"github.com/benchmark/go-chi/internal/presentation/middleware"
	"github.com/go-chi/chi/v5"
	"github.com/go-playground/validator/v10"
)

type Handlers struct {
	ServiceName        string
	Logger             *logging.Logger
	Validator          *validator.Validate
	LoginUseCase       *auth.LoginUseCase
	RefreshUseCase     *auth.RefreshTokenUseCase
	CreateUserUseCase  *user.CreateUserUseCase
	GetUserUseCase     *auth.GetUserUseCase
	ListUsersUseCase   *auth.ListUsersUseCase
	UpdateUserUseCase  *auth.UpdateUserUseCase
	DeleteUserUseCase  *auth.DeleteUserUseCase
}

func (h *Handlers) Health(w http.ResponseWriter, _ *http.Request) {
	middleware.WriteJSON(w, http.StatusOK, dto.HealthResponse{
		Status:    "ok",
		Service:   h.ServiceName,
		Timestamp: time.Now().UTC().Format(time.RFC3339),
	})
}

func (h *Handlers) Login(w http.ResponseWriter, r *http.Request) {
	var req dto.LoginRequest
	if err := decodeAndValidate(h.Validator, r, &req); err != nil {
		writeValidationError(w, err)
		return
	}

	result, err := h.LoginUseCase.Execute(auth.LoginInput{
		Email:    req.Email,
		Password: req.Password,
	})
	if err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}

	h.Logger.Info("login_success", logging.Context{
		"traceId": middleware.GetTraceID(r.Context()),
	})
	middleware.WriteJSON(w, http.StatusOK, result)
}

func (h *Handlers) Refresh(w http.ResponseWriter, r *http.Request) {
	var req dto.RefreshRequest
	if err := decodeAndValidate(h.Validator, r, &req); err != nil {
		writeValidationError(w, err)
		return
	}

	result, err := h.RefreshUseCase.Execute(req.RefreshToken)
	if err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}
	middleware.WriteJSON(w, http.StatusOK, result)
}

func (h *Handlers) CreateUser(w http.ResponseWriter, r *http.Request) {
	var req dto.CreateUserRequest
	if err := decodeAndValidate(h.Validator, r, &req); err != nil {
		writeValidationError(w, err)
		return
	}

	created, err := h.CreateUserUseCase.Execute(user.CreateUserInput{
		Name:          req.Name,
		CPF:           req.CPF,
		BirthDate:     req.BirthDate,
		Gender:        req.Gender,
		MaritalStatus: req.MaritalStatus,
		Email:         req.Email,
		Phone:         req.Phone,
		Password:      req.Password,
		Role:          req.Role,
	})
	if err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}

	h.Logger.Info("user_created", logging.Context{
		"traceId": middleware.GetTraceID(r.Context()),
		"userId":  created.ID,
	})
	middleware.WriteJSON(w, http.StatusCreated, created.ToResponse())
}

func (h *Handlers) ListUsers(w http.ResponseWriter, r *http.Request) {
	page, limit := parsePagination(r)

	result, err := h.ListUsersUseCase.Execute(page, limit)
	if err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}

	data := make([]entities.UserResponse, len(result.Data))
	for i, u := range result.Data {
		data[i] = u.ToResponse()
	}
	middleware.WriteJSON(w, http.StatusOK, map[string]interface{}{
		"data":       data,
		"pagination": result.Pagination,
	})
}

func (h *Handlers) GetUser(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	authUser := middleware.GetAuthUser(r.Context())

	found, err := h.GetUserUseCase.Execute(id, authUser.Sub, authUser.Role)
	if err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}
	middleware.WriteJSON(w, http.StatusOK, found.ToResponse())
}

func (h *Handlers) UpdateUser(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	authUser := middleware.GetAuthUser(r.Context())

	var req dto.UpdateUserRequest
	if err := decodeAndValidate(h.Validator, r, &req); err != nil {
		writeValidationError(w, err)
		return
	}

	var phonePtr **string
	if req.Phone != nil {
		p := req.Phone
		phonePtr = &p
	}

	updated, err := h.UpdateUserUseCase.Execute(id, auth.UpdateUserInput{
		Name:          req.Name,
		BirthDate:     req.BirthDate,
		Gender:        req.Gender,
		MaritalStatus: req.MaritalStatus,
		Email:         req.Email,
		Phone:         phonePtr,
	}, authUser.Sub, authUser.Role)
	if err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}

	h.Logger.Info("user_updated", logging.Context{
		"traceId": middleware.GetTraceID(r.Context()),
		"userId":  id,
	})
	middleware.WriteJSON(w, http.StatusOK, updated.ToResponse())
}

func (h *Handlers) DeleteUser(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	if err := h.DeleteUserUseCase.Execute(id); err != nil {
		if middleware.HandleDomainError(w, err) {
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}

	h.Logger.Info("user_deleted", logging.Context{
		"traceId": middleware.GetTraceID(r.Context()),
		"userId":  id,
	})
	w.WriteHeader(http.StatusNoContent)
}

func parsePagination(r *http.Request) (int, int) {
	page := 1
	limit := 20
	if p := r.URL.Query().Get("page"); p != "" {
		if v, err := strconv.Atoi(p); err == nil && v >= 1 {
			page = v
		}
	}
	if l := r.URL.Query().Get("limit"); l != "" {
		if v, err := strconv.Atoi(l); err == nil && v >= 1 && v <= 100 {
			limit = v
		}
	}
	return page, limit
}

func decodeAndValidate(v *validator.Validate, r *http.Request, target interface{}) error {
	if err := json.NewDecoder(r.Body).Decode(target); err != nil {
		return err
	}
	return v.Struct(target)
}

func writeValidationError(w http.ResponseWriter, err error) {
	details := make([]dto.ErrorDetail, 0)
	if ve, ok := err.(validator.ValidationErrors); ok {
		for _, fe := range ve {
			details = append(details, dto.ErrorDetail{
				Field:   strings.ToLower(fe.Field()),
				Message: validationMessage(fe),
			})
		}
	}
	middleware.WriteJSON(w, http.StatusBadRequest, dto.ErrorResponse{
		Error:   "VALIDATION_ERROR",
		Message: "Dados inválidos",
		Details: details,
	})
}

func validationMessage(fe validator.FieldError) string {
	switch fe.Tag() {
	case "required":
		return "campo obrigatório"
	case "email":
		return "email inválido"
	case "min":
		return "valor abaixo do mínimo permitido"
	case "max":
		return "valor acima do máximo permitido"
	case "len":
		return "tamanho inválido"
	case "numeric":
		return "deve conter apenas números"
	case "e164":
		return "telefone inválido"
	case "oneof":
		return "valor não permitido"
	case "datetime":
		return "data inválida"
	default:
		return fe.Error()
	}
}
