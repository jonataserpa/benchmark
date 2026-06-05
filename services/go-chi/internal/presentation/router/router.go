package router

import (
	"net/http"
	"time"

	"github.com/benchmark/go-chi/internal/domain/entities"
	"github.com/benchmark/go-chi/internal/domain/repositories"
	"github.com/benchmark/go-chi/internal/infrastructure/logging"
	"github.com/benchmark/go-chi/internal/presentation/dto"
	"github.com/benchmark/go-chi/internal/presentation/handlers"
	"github.com/benchmark/go-chi/internal/presentation/middleware"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/cors"
	"github.com/go-chi/httprate"
	"github.com/go-playground/validator/v10"
)

type Config struct {
	ServiceName       string
	APIKey            string
	CORSOrigin        string
	RateLimitMax      int
	RateLimitWindowMs int
	Logger            *logging.Logger
	TokenService      repositories.TokenService
	Handlers          *handlers.Handlers
}

func New(cfg Config) *chi.Mux {
	r := chi.NewRouter()

	r.Use(middleware.TraceID)
	r.Use(middleware.SecurityHeaders)
	r.Use(middleware.RequestLogger(cfg.Logger))
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{cfg.CORSOrigin},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-API-Key", "X-Trace-Id"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	window := time.Duration(cfg.RateLimitWindowMs) * time.Millisecond
	rateLimitMw := httprate.Limit(cfg.RateLimitMax, window, httprate.WithLimitHandler(func(w http.ResponseWriter, _ *http.Request) {
		middleware.WriteJSON(w, http.StatusTooManyRequests, dto.ErrorResponse{
			Error:   "TOO_MANY_REQUESTS",
			Message: "Rate limit excedido",
		})
	}))
	r.Use(func(next http.Handler) http.Handler {
		limited := rateLimitMw(next)
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodPost && r.URL.Path == "/api/v1/users" {
				next.ServeHTTP(w, r)
				return
			}
			limited.ServeHTTP(w, r)
		})
	})

	h := cfg.Handlers
	if h.Validator == nil {
		h.Validator = validator.New()
	}

	r.Get("/api/v1/health", h.Health)

	r.Route("/api/v1/auth", func(r chi.Router) {
		r.With(middleware.RequireAPIKey(cfg.APIKey)).Post("/login", h.Login)
		r.Post("/refresh", h.Refresh)
	})

	r.Route("/api/v1/users", func(r chi.Router) {
		r.With(middleware.RequireAuth(cfg.TokenService), middleware.RequireRole(entities.RoleAdmin, entities.RoleOperator)).Get("/", h.ListUsers)
		r.With(middleware.RequireAuth(cfg.TokenService), middleware.RequireRole(entities.RoleAdmin)).Post("/", h.CreateUser)

		r.Route("/{id}", func(r chi.Router) {
			r.With(middleware.RequireAuth(cfg.TokenService)).Get("/", h.GetUser)
			r.With(middleware.RequireAuth(cfg.TokenService)).Put("/", h.UpdateUser)
			r.With(middleware.RequireAuth(cfg.TokenService), middleware.RequireRole(entities.RoleAdmin)).Delete("/", h.DeleteUser)
		})
	})

	return r
}
