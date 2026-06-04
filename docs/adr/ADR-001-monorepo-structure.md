# ADR-001: Estrutura do Monorepo Benchmark

## Status
Aceito

## Contexto
Precisamos comparar performance, agilidade e testabilidade de 5 runtimes (Node.js, Bun, Go, Rust, Java) com APIs equivalentes, isoladas e reproduzíveis via Docker.

## Decisão
- Monorepo em `/banchmark` com pasta `services/` contendo um projeto por runtime
- Contrato único em `docs/openapi.yaml` como fonte da verdade
- PostgreSQL compartilhado com **5 databases isolados** (`benchmark_node`, `benchmark_bun`, etc.)
- Portas HTTP fixas: 3001 (Node), 3002 (Bun), 3003 (Go), 3004 (Rust), 3005 (Java)
- Clean Architecture + DDD em todas as implementações com camadas: `domain`, `application`, `infrastructure`, `presentation`
- Docker Compose com **profiles** por serviço (`node`, `bun`, `go`, `rust`, `java`, `all`)

## Consequências
- Paridade de contrato facilita benchmarks justos com k6
- Isolamento de DB evita interferência entre serviços
- Profiles permitem subir apenas o serviço desejado
- Overhead de manter 5 codebases sincronizados com OpenAPI
