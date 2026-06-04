# node-fastify — Node.js + Fastify + Prisma

Implementação de referência do benchmark multi-linguagem.

## Stack

- Node.js 22 LTS
- Fastify 5
- Prisma ORM
- TypeScript strict
- Vitest

## Quick Start

```bash
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed    # admin + JWT no stdout
npm run dev        # http://localhost:3001
```

## Docker

```bash
# Na raiz do monorepo
docker compose --profile node up -d --build
make seed-node   # preferencial: seed dentro do container

# Ou manualmente no container:
docker exec benchmark-node node dist/infrastructure/database/seed.js
```

> A imagem de produção não inclui `tsx` nem `src/` — use o bundle em `dist/`.

## Testes

```bash
npm test
npm run test:coverage
```

## Endpoints

| Método | Rota | Auth |
|--------|------|------|
| GET | `/api/v1/health` | Pública |
| POST | `/api/v1/auth/login` | X-API-Key |
| POST | `/api/v1/auth/refresh` | refreshToken |
| CRUD | `/api/v1/users` | JWT + RBAC |

## k6

```bash
make k6-node   # na raiz
```

## Porta

**3001** — database `benchmark_node`
