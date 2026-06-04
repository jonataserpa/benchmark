# ADR-007: Java — Spring Boot + JPA

## Status
Aceito

## Contexto
Java deve usar Spring Boot (framework mais popular) com JPA/Hibernate como ORM padrão.

## Decisão
- **Runtime:** Java 21 LTS (Eclipse Temurin)
- **Framework:** Spring Boot 3.4+
- **Security:** Spring Security 6 com JWT Resource Server
- **ORM:** Spring Data JPA (Hibernate)
- **Migrations:** Flyway
- **Validação:** Bean Validation (JSR-380)
- **Testes:** JUnit 5 + MockMvc + Testcontainers
- **Porta:** 3005
- **Database:** `benchmark_java`

## Consequências
- Estrutura Maven/Gradle com pacotes: `domain`, `application`, `infrastructure`, `presentation`
- Spring Security config centralizada para RBAC
- Flyway migrations em `src/main/resources/db/migration/`
