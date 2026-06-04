# Revisão OWASP Top 10 — Cross-Service

Checklist aplicado a todos os 5 serviços do benchmark.

| # | Categoria | Status | Implementação comum |
|---|-----------|--------|---------------------|
| A01 | Broken Access Control | ✅ | RBAC middleware; ownership em GET/PUT /users/{id} |
| A02 | Cryptographic Failures | ✅ | bcrypt cost 12; JWT RS256; secrets via env |
| A03 | Injection | ✅ | ORM parametrizado (Prisma/Drizzle/GORM/SQLx/JPA); validação entrada |
| A04 | Insecure Design | ✅ | Rate limiting; audit logs em mutações; lockout login |
| A05 | Security Misconfiguration | ✅ | Security headers; Docker non-root; fail-fast sem secrets |
| A06 | Vulnerable Components | ⚠️ | Auditar periodicamente: `npm audit`, `cargo audit`, OWASP dependency-check |
| A07 | Auth Failures | ✅ | JWT 15min + refresh 7d; lockout 5 falhas / 15min |
| A08 | Integrity Failures | ✅ | JWT assinado RS256; migrations versionadas |
| A09 | Logging Failures | ✅ | JSON estruturado com traceId em todas requests |
| A10 | SSRF | N/A | Sem fetch de URLs externas |

## Por serviço

| Serviço | Headers | Rate Limit | CORS | Non-root Docker |
|---------|---------|------------|------|-----------------|
| node-fastify | @fastify/helmet | @fastify/rate-limit | @fastify/cors | ✅ |
| bun-native | manual | in-memory | manual | ✅ |
| go-chi | middleware | in-memory | middleware | ✅ |
| rust-axum | tower-http | tower-governor | tower-http | ✅ |
| java-spring | Spring Security | Bucket4j/filter | WebMvcConfigurer | ✅ |

## Rota pública

Apenas `GET /api/v1/health` — verificado em todos os serviços.

## Recomendações pós-benchmark

1. Rotacionar `API_KEY` e chaves RSA em produção
2. Habilitar HTTPS no nginx com certificados reais
3. Rate limiting distribuído (Redis) para múltiplas instâncias
4. Dependabot / Renovate em cada serviço
