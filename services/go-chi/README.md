# go-chi — Benchmark User API (Go)

Serviço de referência em **Go 1.23+** com [chi v5](https://github.com/go-chi/chi), GORM e Clean Architecture, espelhando o contrato `docs/openapi.yaml`.

## Stack

- **Router:** chi v5
- **ORM:** GORM + PostgreSQL
- **Migrations:** golang-migrate
- **Auth:** JWT RS256, bcrypt (cost 12)
- **Validation:** go-playground/validator/v10

## Porta e database

| Item     | Valor          |
|----------|----------------|
| Porta    | 3003           |
| Database | benchmark_go   |

## Desenvolvimento

```bash
cp .env.example .env
# Ajuste DATABASE_URL e API_KEY

# Migrations (requer golang-migrate CLI ou via Docker)
migrate -path migrations -database "$DATABASE_URL" up

go run ./cmd/seed
go run ./cmd/server
```

## Testes

```bash
go test ./...
```

## Build

```bash
go build ./cmd/server
go build ./cmd/seed
```

## Docker

```bash
docker build -t benchmark-go-chi .
docker run --env-file .env -p 3003:3003 benchmark-go-chi
```

## Rotas

| Método | Rota | Auth |
|--------|------|------|
| GET | `/api/v1/health` | Pública |
| POST | `/api/v1/auth/login` | X-API-Key |
| POST | `/api/v1/auth/refresh` | Body refreshToken |
| GET | `/api/v1/users` | Bearer (ADMIN, OPERATOR) |
| POST | `/api/v1/users` | Bearer (ADMIN) |
| GET | `/api/v1/users/{id}` | Bearer (ownership/RBAC) |
| PUT | `/api/v1/users/{id}` | Bearer (ownership/RBAC) |
| DELETE | `/api/v1/users/{id}` | Bearer (ADMIN) |

## Estrutura

```
cmd/server/          # Entry point HTTP
cmd/seed/            # Seed admin + JWT
internal/domain/     # Entities, CPF, ports
internal/application/# Use cases
internal/infrastructure/
internal/presentation/
migrations/          # SQL migrations
```
