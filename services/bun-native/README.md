# bun-native

API de usuários do benchmark em **Bun.serve** nativo (sem Fastify/Hono), com **Drizzle ORM** e Clean Architecture.

## Stack

- Runtime: Bun 1.x
- HTTP: `Bun.serve` + router manual
- ORM: Drizzle + postgres.js
- Validação: Zod
- Auth: JWT RS256, bcrypt cost 12, `X-API-Key` no login

## Porta e database

| Item | Valor |
|------|-------|
| Porta | 3002 |
| Database | `benchmark_bun` |

## Desenvolvimento

```bash
cp .env.example .env
# Configure DATABASE_URL e API_KEY

bun install
bun run db:migrate
bun run db:seed
bun run dev
```

## Testes

```bash
bun test
bun run lint
bun run build
```

## Rotas (prefixo `/api/v1`)

| Método | Rota | Auth |
|--------|------|------|
| GET | `/health` | Pública |
| POST | `/auth/login` | `X-API-Key` |
| POST | `/auth/refresh` | Body `refreshToken` |
| GET/POST | `/users` | JWT + RBAC |
| GET/PUT/DELETE | `/users/:id` | JWT + RBAC |

Contrato completo: `docs/openapi.yaml`.

## Docker

```bash
docker build -t benchmark-bun .
docker run -p 3002:3002 --env-file .env benchmark-bun
```
