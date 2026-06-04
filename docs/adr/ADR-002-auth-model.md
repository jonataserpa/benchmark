# ADR-002: Modelo de Autenticação e Autorização

## Status
Aceito

## Contexto
O benchmark exige segurança alinhada ao OWASP Top 10, com **apenas uma rota pública** (`GET /health`) e controle de acesso granular.

## Decisão
- **Rota pública única:** `GET /api/v1/health` — sem headers de autenticação
- **Login:** `POST /api/v1/auth/login` exige header `X-API-Key` (valor em env `API_KEY`) + body `{ email, password }`
- **JWT RS256:** access token (15 min) + refresh token (7 dias)
- **RBAC:** roles `ADMIN`, `OPERATOR`, `USER`
- **Bootstrap:** seed cria usuário admin e imprime JWT inicial para dev/k6
- **Senhas:** bcrypt cost 12
- **Lockout:** após 5 tentativas falhas de login, bloqueio por 15 minutos

### Matriz RBAC

| Rota | ADMIN | OPERATOR | USER |
|------|-------|----------|------|
| POST /users | ✓ | ✗ | ✗ |
| GET /users | ✓ | ✓ | ✗ |
| GET /users/{id} | ✓ | ✓ | owner |
| PUT /users/{id} | ✓ | ✗ | owner |
| DELETE /users/{id} | ✓ | ✗ | ✗ |

## Consequências
- k6 e testes usam JWT do seed ou login com X-API-Key
- Chaves RSA geradas no bootstrap ou via env (nunca hardcoded)
- Todas as implementações devem replicar este modelo exatamente
