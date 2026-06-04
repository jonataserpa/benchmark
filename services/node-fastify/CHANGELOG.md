# Changelog — node-fastify

## [Unreleased]

### Added
- Implementação completa Fastify 5 + Prisma + TypeScript
- Clean Architecture: domain, application, infrastructure, presentation
- Entidade User, Value Object CPF com validação BR
- Use cases: CreateUser, Login, Refresh, GetUser, ListUsers, UpdateUser, DeleteUser
- RBAC: ADMIN, OPERATOR, USER
- JWT RS256, bcrypt cost 12, rate limit, helmet, CORS
- Logs JSON estruturados com traceId
- Seed admin com output de JWT
- Testes Vitest: domain (CPF, User), application (CreateUser)
- Dockerfile multi-stage non-root
- Migrations Prisma iniciais
