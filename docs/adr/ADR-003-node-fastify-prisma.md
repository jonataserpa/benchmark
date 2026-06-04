# ADR-003: Node.js — Fastify + Prisma

## Status
Aceito

## Contexto
Node.js é a implementação de referência do benchmark. Deve usar Fastify (exigência) e o ORM mais popular do ecossistema.

## Decisão
- **Runtime:** Node.js 22 LTS
- **Framework:** Fastify 5
- **ORM:** Prisma
- **Validação:** Zod
- **Testes:** Vitest + Supertest + Testcontainers
- **Porta:** 3001
- **Database:** `benchmark_node`

### Plugins Fastify
- `@fastify/jwt` — JWT RS256
- `@fastify/helmet` — security headers
- `@fastify/rate-limit` — rate limiting
- `@fastify/cors` — CORS restrito

## Consequências
- Implementação de referência para as demais linguagens
- Prisma migrations versionadas em `prisma/migrations/`
- TypeScript strict mode
