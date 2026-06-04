# ADR-006: Rust — Axum + SQLx

## Status
Aceito

## Contexto
Rust não possui HTTP server async maduro na stdlib. Axum é o padrão de facto no ecossistema Tokio.

## Decisão
- **Runtime:** Rust stable (latest)
- **Framework:** Axum 0.7+ com Tower middleware
- **ORM/DB:** SQLx (queries compile-time checked, mais popular que Diesel para APIs)
- **Validação:** validator crate
- **Migrations:** SQLx migrate
- **Testes:** cargo test + sqlx-test
- **Porta:** 3004
- **Database:** `benchmark_rust`

## Consequências
- SQLx exige `DATABASE_URL` em compile-time para query checking (Docker build stage resolve)
- Tower fornece trace, CORS, rate limiting composable
- Estrutura: `src/domain`, `src/application`, `src/infrastructure`, `src/presentation`
