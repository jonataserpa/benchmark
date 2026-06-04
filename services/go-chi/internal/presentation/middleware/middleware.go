package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	domainerrors "github.com/benchmark/go-chi/internal/domain/errors"
	"github.com/benchmark/go-chi/internal/domain/repositories"
	"github.com/benchmark/go-chi/internal/infrastructure/logging"
	"github.com/benchmark/go-chi/internal/presentation/dto"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/google/uuid"
)

type contextKey string

const (
	ContextKeyAuthUser contextKey = "authUser"
	ContextKeyTraceID  contextKey = "traceId"
)

type AuthUser struct {
	Sub   string
	Email string
	Role  entities.Role
}

func TraceID(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		traceID := r.Header.Get("X-Trace-Id")
		if traceID == "" {
			traceID = uuid.New().String()
		}
		ctx := context.WithValue(r.Context(), ContextKeyTraceID, traceID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func GetTraceID(ctx context.Context) string {
	if v, ok := ctx.Value(ContextKeyTraceID).(string); ok {
		return v
	}
	return ""
}

func RequestLogger(logger *logging.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			ww := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
			next.ServeHTTP(ww, r)

			userID := ""
			if auth := GetAuthUser(r.Context()); auth != nil {
				userID = auth.Sub
			}

			logger.Info("request_completed", logging.Context{
				"traceId":    GetTraceID(r.Context()),
				"method":     r.Method,
				"path":       r.URL.Path,
				"statusCode": ww.Status(),
				"durationMs": time.Since(start).Milliseconds(),
				"userId":     userID,
			})
		})
	}
}

func SecurityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-XSS-Protection", "1; mode=block")
		w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		w.Header().Set("Content-Security-Policy", "default-src 'self'")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		next.ServeHTTP(w, r)
	})
}

func RequireAPIKey(expectedKey string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			apiKey := r.Header.Get("X-API-Key")
			if apiKey == "" || apiKey != expectedKey {
				WriteJSON(w, http.StatusUnauthorized, dto.ErrorResponse{
					Error:   "UNAUTHORIZED",
					Message: "API Key inválida ou ausente",
				})
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func RequireAuth(tokenService repositories.TokenService) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			authHeader := r.Header.Get("Authorization")
			if !strings.HasPrefix(authHeader, "Bearer ") {
				WriteJSON(w, http.StatusUnauthorized, dto.ErrorResponse{
					Error:   "UNAUTHORIZED",
					Message: "Token ausente",
				})
				return
			}
			token := strings.TrimPrefix(authHeader, "Bearer ")
			payload, err := tokenService.VerifyAccessToken(token)
			if err != nil {
				WriteJSON(w, http.StatusUnauthorized, dto.ErrorResponse{
					Error:   "UNAUTHORIZED",
					Message: "Token inválido ou expirado",
				})
				return
			}
			authUser := &AuthUser{
				Sub:   payload.Sub,
				Email: payload.Email,
				Role:  payload.Role,
			}
			ctx := context.WithValue(r.Context(), ContextKeyAuthUser, authUser)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func RequireRole(roles ...entities.Role) func(http.Handler) http.Handler {
	roleSet := make(map[entities.Role]struct{}, len(roles))
	for _, role := range roles {
		roleSet[role] = struct{}{}
	}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			auth := GetAuthUser(r.Context())
			if auth == nil {
				WriteJSON(w, http.StatusUnauthorized, dto.ErrorResponse{
					Error:   "UNAUTHORIZED",
					Message: "Token ausente",
				})
				return
			}
			if _, ok := roleSet[auth.Role]; !ok {
				WriteJSON(w, http.StatusForbidden, dto.ErrorResponse{
					Error:   "FORBIDDEN",
					Message: "Permissão insuficiente",
				})
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func GetAuthUser(ctx context.Context) *AuthUser {
	if v, ok := ctx.Value(ContextKeyAuthUser).(*AuthUser); ok {
		return v
	}
	return nil
}

func HandleDomainError(w http.ResponseWriter, err error) bool {
	var domainErr *domainerrors.DomainError
	if !errorsAs(err, &domainErr) {
		return false
	}
	statusMap := map[string]int{
		"VALIDATION_ERROR": 400,
		"UNAUTHORIZED":     401,
		"FORBIDDEN":        403,
		"NOT_FOUND":        404,
		"CONFLICT":         409,
		"INVALID_CPF":      400,
	}
	status := statusMap[domainErr.Code]
	if status == 0 {
		status = 400
	}
	WriteJSON(w, status, dto.ErrorResponse{
		Error:   domainErr.Code,
		Message: domainErr.Message,
	})
	return true
}

func errorsAs(err error, target **domainerrors.DomainError) bool {
	if err == nil {
		return false
	}
	if de, ok := err.(*domainerrors.DomainError); ok {
		*target = de
		return true
	}
	return false
}

func WriteJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
