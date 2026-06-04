# Changelog — java-spring

## [1.0.0] — 2026-06-04

### Added
- Serviço Spring Boot 3.4 com Clean Architecture (domain, application, infrastructure, presentation)
- Rotas conforme `docs/openapi.yaml` em `/api/v1`
- Spring Security 6 com JWT RS256, API Key no login, RBAC por role
- Spring Data JPA + Flyway migrations PostgreSQL
- Validação Bean Validation (JSR-380), CPF algoritmo BR, idade ≥ 18
- bcrypt cost 12, rate limiting, CORS, security headers
- Logging JSON estruturado com traceId
- SeedRunner admin + output JWT
- Dockerfile eclipse-temurin:21-jre-alpine non-root porta 3005
- Testes JUnit 5 domain (Cpf, User)
