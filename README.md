# Benchmark Multi-Linguagem

Monorepo comparando **Node.js**, **Bun.js**, **Go**, **Rust** e **Java** com API idêntica de cadastro de usuários.

## Objetivo

Medir **performance**, **agilidade** e **testabilidade** de cada runtime com:
- Clean Architecture + DDD + TDD + SOLID
- OWASP Top 10
- PostgreSQL isolado por serviço
- Docker Compose + k6 + nginx com CPU limits

## Serviços

| Serviço | Stack | Porta | Profile |
|---------|-------|-------|---------|
| node-fastify | Fastify + Prisma | 3001 | `node` |
| bun-native | Bun.serve + Drizzle | 3002 | `bun` |
| go-chi | chi + GORM | 3003 | `go` |
| rust-axum | Axum + SQLx | 3004 | `rust` |
| java-spring | Spring Boot + JPA | 3005 | `java` |

## Pré-requisitos

- Docker & Docker Compose v2
- Make (opcional, recomendado)
- Node 22+, Bun 1.x, Go 1.23+, Rust stable, Java 21 (apenas para dev local)

## Quick Start

> **Importante:** rode `make` sempre na **raiz do monorepo** (pasta `banchmark/`).

```bash
cd banchmark   # raiz do monorepo
cp .env.example .env

# Tudo de uma vez: sobe containers + migrations + seed admin + JWT
make bootstrap-node

# Ou passo a passo:
make up-node          # migrations rodam automaticamente ao iniciar o container
make seed-node        # cria admin (se não existir) e imprime JWT
make db-status-node   # verifica tabelas e usuários
```

# Testes
make test-node

# Load test k6
make k6-node BASE_URL=http://localhost:3001
```

### Seed: container vs local

`make seed-node` **prioriza o container** `benchmark-node`:

| Situação | Onde roda | Conexão DB |
|----------|-----------|------------|
| Container up | Dentro do Docker | `postgres:5432/benchmark_node` |
| Container down | Host (`npm run db:seed`) | `.env` local (ex.: `localhost:5433`) |

O JWT do admin é impresso no terminal após o seed.

### Migrations e tabelas

As **migrations já existem** em `services/node-fastify/prisma/migrations/` e rodam **automaticamente** quando o container sobe:

```
npx prisma migrate deploy && node dist/main.js
```

Tabelas criadas: `users`, `refresh_tokens`.

O **seed só cria o usuário admin** (`admin@benchmark.local`). Se rodar de novo, verá `Admin já existia` — isso é normal (idempotente). Para criar outros usuários, use `POST /api/v1/users` com o JWT admin.

**Sem Make** (de qualquer pasta):

```bash
docker exec benchmark-node npx prisma migrate deploy   # migrations
docker exec benchmark-node node dist/infrastructure/database/seed.js   # seed
```

## Subir todos os serviços

```bash
docker compose --profile all up -d
```

## Nginx (load balance + CPU limit)

```bash
BENCHMARK_TARGET=node docker compose -f docker-compose.nginx.yml up -d
# Proxy em http://localhost:8080
```

## Documentação

- [AGENTS.md](AGENTS.md) — roles e regras para IAs
- [docs/openapi.yaml](docs/openapi.yaml) — contrato da API
- [docs/adr/](docs/adr/) — Architecture Decision Records
- [docs/BENCHMARK_MATRIX.md](docs/BENCHMARK_MATRIX.md) — matriz comparativa
- [docs/OWASP_REVIEW.md](docs/OWASP_REVIEW.md) — revisão de segurança
- [infra/k6/README.md](infra/k6/README.md) — load testing
- [CHANGELOG.md](CHANGELOG.md) — histórico do monorepo

## Serviços — READMEs individuais

| Serviço | README |
|---------|--------|
| node-fastify | [services/node-fastify/README.md](services/node-fastify/README.md) |
| bun-native | [services/bun-native/README.md](services/bun-native/README.md) |
| go-chi | [services/go-chi/README.md](services/go-chi/README.md) |
| rust-axum | [services/rust-axum/README.md](services/rust-axum/README.md) |
| java-spring | [services/java-spring/README.md](services/java-spring/README.md) |

## Portas

| Recurso | Porta |
|---------|-------|
| PostgreSQL (host) | 5433 (padrão; `POSTGRES_HOST_PORT` no `.env`) |
| PostgreSQL (rede Docker) | 5432 |
| Node | 3001 |
| Bun | 3002 |
| Go | 3003 |
| Rust | 3004 |
| Java | 3005 |
| Nginx proxy | 8080 |

## Licença

MIT
