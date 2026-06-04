# Changelog — go-chi

## [Unreleased]

### Added
- Implementação completa Go 1.23 + chi v5 + GORM
- Clean Architecture: domain, application, infrastructure, presentation
- Entidade User, Value Object CPF com validação BR
- Use cases: CreateUser, Login, Refresh, GetUser, ListUsers, UpdateUser, DeleteUser
- RBAC: ADMIN, OPERATOR, USER
- JWT RS256, bcrypt cost 12, rate limit, security headers, CORS
- Logs JSON estruturados com traceId
- Seed admin com output de JWT (`cmd/seed`)
- Testes testify: domain (CPF, User), application (CreateUser)
- Dockerfile multi-stage non-root (porta 3003)
- Migrations golang-migrate iniciais
