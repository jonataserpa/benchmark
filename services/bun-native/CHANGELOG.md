# Changelog — bun-native

## [1.0.0] - 2026-06-04

### Added

- Serviço completo com `Bun.serve`, Clean Architecture (domain/application/infrastructure/presentation)
- Drizzle ORM + migration SQL em `drizzle/0000_init.sql`
- Rotas alinhadas ao OpenAPI: health, auth (login/refresh), CRUD users com RBAC
- CPF (algoritmo BR), bcrypt, JWT RS256, rate limit, CORS, security headers, logs JSON
- `seed.ts` para admin + impressão de JWT
- Dockerfile multi-stage Alpine, usuário non-root, porta 3002
- Testes unitários com `bun test`
