# AGENTS — Orquestração de IAs no Benchmark

Este documento define **roles**, regras e sequência de trabalho para agentes de IA implementando o monorepo benchmark.

## Objetivo

Comparar **performance**, **agilidade** e **testabilidade** de 5 runtimes com API idêntica, seguindo Clean Architecture, DDD, TDD, SOLID e OWASP Top 10.

## Roles

| Role | Escopo | Responsabilidades |
|------|--------|-------------------|
| `architect` | Raiz, `docs/` | ADRs, OpenAPI, estrutura comum, revisão de paridade |
| `node-engineer` | `services/node-fastify/` | Implementação referência (Fase 1) |
| `bun-engineer` | `services/bun-native/` | Espelhar contrato Node (Fase 2) |
| `go-engineer` | `services/go-chi/` | Implementação Go (Fase 3) |
| `rust-engineer` | `services/rust-axum/` | Implementação Rust (Fase 4) |
| `java-engineer` | `services/java-spring/` | Implementação Java (Fase 5) |
| `infra-engineer` | `infra/`, Docker, k6, nginx | Infraestrutura de benchmark (Fase 6) |
| `reviewer` | Transversal | OWASP checklist, paridade OpenAPI, qualidade |

## Sequência obrigatória

1. **Fase 0** — Fundação (architect)
2. **Fase 1** — Node.js referência (node-engineer → reviewer)
3. **Fase 2** — Bun.js (bun-engineer → reviewer)
4. **Fase 3** — Go (go-engineer → reviewer)
5. **Fase 4** — Rust (rust-engineer → reviewer)
6. **Fase 5** — Java (java-engineer → reviewer)
7. **Fase 6** — Infra k6/nginx (infra-engineer)
8. **Fase 7** — Docs finais (architect + reviewer)

## Regras para todas as IAs

1. **Contrato:** `docs/openapi.yaml` é fonte da verdade — rotas, schemas e status codes devem ser idênticos
2. **Arquitetura:** camadas `domain` → `application` → `infrastructure` → `presentation` (dependência inward)
3. **TDD:** escrever testes antes ou junto com use cases; domain/application ≥ 90% cobertura
4. **Segurança:** apenas `GET /health` é pública; login exige `X-API-Key`; JWT RS256; bcrypt cost 12
5. **Logging:** JSON estruturado conforme `.cursor/rules/logging-standard.mdc`
6. **Changelog:** atualizar `services/<nome>/CHANGELOG.md` e `CHANGELOG.md` raiz ao final de cada fase
7. **Secrets:** nunca commitar `.env`, chaves RSA ou senhas; usar `.env.example`
8. **Docker:** cada serviço com Dockerfile multi-stage, non-root user, healthcheck

## Checklist reviewer (após cada fase)

- [ ] Rotas e schemas batem com OpenAPI
- [ ] RBAC correto por rota
- [ ] Validação CPF (algoritmo BR), email, idade ≥ 18
- [ ] Logs JSON em requests e erros
- [ ] Testes passando (unit + integration)
- [ ] Seed admin funcional
- [ ] Dockerfile builda e sobe com docker compose
- [ ] OWASP checklist em `.cursor/rules/security-owasp.mdc`

## Portas e databases

| Serviço | Porta | Database |
|---------|-------|----------|
| node-fastify | 3001 | benchmark_node |
| bun-native | 3002 | benchmark_bun |
| go-chi | 3003 | benchmark_go |
| rust-axum | 3004 | benchmark_rust |
| java-spring | 3005 | benchmark_java |

## Comandos úteis (após Fase 6)

```bash
make up-node          # Sobe postgres + node
make seed-node        # Seed admin + imprime JWT
make test-node        # Testes do serviço
make k6-node          # Load test k6
make nginx-node       # Nginx LB apontando para node
```
