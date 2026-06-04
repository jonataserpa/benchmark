# rust-axum — Benchmark User API

Serviço Rust (Axum) do benchmark multi-linguagem, implementando o contrato OpenAPI unificado.

## Stack

- **Axum 0.7** + Tower middleware
- **SQLx** + PostgreSQL
- **Tokio** async runtime
- **JWT RS256**, bcrypt (cost 12), validação CPF BR
- Clean Architecture: `domain` → `application` → `infrastructure` → `presentation`

## Porta e database

| Item | Valor |
|------|-------|
| Porta | 3004 |
| Database | `benchmark_rust` |
| Base path | `/api/v1` |

## Desenvolvimento

```bash
cp .env.example .env
# Configure DATABASE_URL e demais variáveis

cargo run
cargo test
cargo run --bin seed
```

## Rotas

| Método | Rota | Auth |
|--------|------|------|
| GET | `/api/v1/health` | Pública |
| POST | `/api/v1/auth/login` | X-API-Key |
| POST | `/api/v1/auth/refresh` | Bearer (refresh token no body) |
| GET | `/api/v1/users` | Bearer (ADMIN/OPERATOR) |
| POST | `/api/v1/users` | Bearer (ADMIN) |
| GET | `/api/v1/users/{id}` | Bearer (ownership/RBAC) |
| PUT | `/api/v1/users/{id}` | Bearer (ownership/RBAC) |
| DELETE | `/api/v1/users/{id}` | Bearer (ADMIN) |

## Docker

```bash
docker build -t rust-axum .
docker run -p 3004:3004 --env-file .env rust-axum
```

## Testes

```bash
cargo test
```

Testes de domínio cobrem validação de CPF e regras RBAC da entidade User.
