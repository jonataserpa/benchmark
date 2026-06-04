# Changelog — Monorepo Benchmark

All notable changes to this monorepo are documented here.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added — Fase 0 (Fundação)
- Estrutura inicial do monorepo com 5 serviços
- ADRs 001–007 em `docs/adr/`
- Contrato OpenAPI unificado em `docs/openapi.yaml`
- AGENTS.md com roles para orquestração de IAs
- Regras Cursor em `.cursor/rules/`
- Script init PostgreSQL com 5 databases isolados
- `.env.example`, `.gitignore`, README raiz

### Added — Fase 1 (node-fastify)
- Serviço referência: Fastify 5 + Prisma + TypeScript
- Clean Architecture completa com TDD (15 testes)
- Dockerfile multi-stage, porta 3001

### Added — Fase 2 (bun-native)
- Bun.serve nativo + Drizzle ORM + TypeScript
- Paridade OpenAPI com node-fastify (15 testes)
- Dockerfile oven/bun, porta 3002

### Added — Fase 3 (go-chi)
- chi v5 + GORM + golang-migrate
- Clean Architecture em `internal/`
- Testes testify (15 casos), porta 3003

### Added — Fase 4 (rust-axum)
- Axum + SQLx + Tower middleware
- Testes cargo (12 casos), porta 3004

### Added — Fase 5 (java-spring)
- Spring Boot 3.4 + JPA + Flyway + Spring Security
- Testes JUnit 5 (12 casos), porta 3005

### Added — Fase 6 (Infra)
- `docker-compose.yml` com profiles por serviço
- `docker-compose.nginx.yml` com LB, CPU limits, 2 réplicas
- Configs nginx por target (`infra/nginx/conf.d/`)
- Scripts k6: health, auth, crud-users, load-test
- Makefile com comandos up/seed/test/k6/nginx

### Added — Fase 7 (Documentação)
- README por serviço
- `docs/BENCHMARK_MATRIX.md` — template comparativo
- `docs/OWASP_REVIEW.md` — revisão cross-service
- `infra/k6/README.md`

## [1.0.0] — 2026-06-04

Primeira entrega completa do monorepo benchmark multi-linguagem.
