# ADR-005: Go — chi + GORM

## Status
Aceito

## Contexto
Go deve priorizar ecossistema nativo. `net/http` é a base; chi é um router leve idiomático em Go.

## Decisão
- **Runtime:** Go 1.23+
- **Router:** chi v5 (extensão leve de net/http)
- **ORM:** GORM (ORM mais popular em Go)
- **Validação:** go-playground/validator v10
- **Migrations:** golang-migrate
- **Testes:** testify + httptest + testcontainers-go
- **Porta:** 3003
- **Database:** `benchmark_go`

## Consequências
- chi fornece middleware chain compatível com net/http stdlib
- GORM abstrai SQL mas mantém queries parametrizadas (anti-injection)
- Estrutura de pacotes Go: `internal/domain`, `internal/application`, etc.
