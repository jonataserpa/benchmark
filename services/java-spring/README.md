# java-spring — Benchmark User API

Implementação Java (Spring Boot 3.4) do contrato unificado de usuários para benchmark multi-linguagem.

## Stack

- Spring Boot 3.4, Spring Security 6, Spring Data JPA
- PostgreSQL + Flyway
- JWT RS256 (Nimbus JOSE), bcrypt cost 12
- Clean Architecture: `com.benchmark.domain`, `application`, `infrastructure`, `presentation`

## Porta e database

| Item     | Valor            |
|----------|------------------|
| Porta    | 3005             |
| Database | `benchmark_java` |

## Desenvolvimento local

```bash
cp .env.example .env
# Configure DATABASE_URL, API_KEY, etc.

# Requer JDK 21+ (JAVA_HOME)
./mvnw spring-boot:run
```

## Testes

```bash
./mvnw test
```

## Docker

```bash
docker build -t benchmark-java-spring .
docker run -p 3005:3005 --env-file .env benchmark-java-spring
```

## Rotas

Base: `http://localhost:3005/api/v1`

| Método | Rota            | Auth                    |
|--------|-----------------|-------------------------|
| GET    | `/health`       | Pública                 |
| POST   | `/auth/login`   | X-API-Key               |
| POST   | `/auth/refresh` | Refresh token (body)    |
| GET    | `/users`        | JWT (ADMIN, OPERATOR)   |
| POST   | `/users`        | JWT (ADMIN)             |
| GET    | `/users/{id}`   | JWT (ownership/RBAC)    |
| PUT    | `/users/{id}`   | JWT (ownership/RBAC)    |
| DELETE | `/users/{id}`   | JWT (ADMIN)             |

Contrato completo: [`docs/openapi.yaml`](../../docs/openapi.yaml)

## Seed admin

Na inicialização, `SeedRunner` cria o admin (se não existir) e imprime um JWT de access token no stdout para testes/k6.
