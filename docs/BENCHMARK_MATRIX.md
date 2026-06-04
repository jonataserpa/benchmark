# Matriz Comparativa — Benchmark Multi-Linguagem

Template para registrar resultados após executar k6 e avaliar agilidade/testabilidade.

> Preencha após rodar `make k6-<serviço>` com hardware consistente (mesmo `CPU_LIMIT`, mesma máquina).

## Performance (k6 — `load-test.js`)

| Serviço | P95 (ms) | P99 (ms) | RPS | Error Rate | Data |
|---------|----------|----------|-----|------------|------|
| node-fastify | — | — | — | — | |
| bun-native | — | — | — | — | |
| go-chi | — | — | — | — | |
| rust-axum | — | — | — | — | |
| java-spring | — | — | — | — | |

### Configuração do teste

```
VUs: 20
Duration: 2m (+ ramp up/down 30s)
CPU_LIMIT: 0.5 por réplica
Cenário: health + list users autenticado
```

## Agilidade (subjetivo / DX)

| Critério | Node | Bun | Go | Rust | Java |
|----------|------|-----|----|----|------|
| Linhas de código (aprox.) | | | | | |
| Tempo setup inicial | | | | | |
| Velocidade hot reload | | | | | |
| Complexidade ORM/migrations | | | | | |
| Curva de aprendizado (1-5) | | | | | |

## Testabilidade

| Serviço | Testes unitários | Cobertura domain | Tempo execução testes |
|---------|------------------|------------------|----------------------|
| node-fastify | Vitest (15+) | — | — |
| bun-native | bun test (15+) | — | — |
| go-chi | testify (15+) | — | — |
| rust-axum | cargo test (12+) | — | — |
| java-spring | JUnit 5 (12+) | — | — |

## Como coletar métricas

```bash
# 1. Subir serviço isolado
make up-node

# 2. Aguardar healthy
docker compose ps

# 3. Seed (obter JWT se necessário)
make seed-node

# 4. Load test
make k6-node

# 5. Com nginx + 2 réplicas + CPU limit
make nginx-node
make k6-node BASE_URL=http://localhost:8080
```

## Notas

- Compare sempre **um serviço por vez** para isolamento justo
- Use `docker stats` para monitorar CPU/memória durante testes
- Documente versões exatas dos runtimes no momento do benchmark
