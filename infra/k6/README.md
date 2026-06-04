# k6 — Load Testing

Scripts de teste de carga para o benchmark multi-linguagem.

## Scripts

| Script | Descrição |
|--------|-----------|
| `health.js` | Baseline latência do health check |
| `auth.js` | Login com X-API-Key |
| `crud-users.js` | Fluxo CRUD autenticado (requer ADMIN_JWT) |
| `load-test.js` | Cenário completo configurável |

## Execução

```bash
# Via Makefile (recomendado)
make k6-node
make k6-bun BASE_URL=http://localhost:3002

# Via docker compose
docker compose -f infra/k6/docker-compose.k6.yml run --rm k6 run /scripts/health.js \
  -e BASE_URL=http://localhost:3001

# Cenário completo com variáveis
docker compose -f infra/k6/docker-compose.k6.yml run --rm k6 run /scripts/load-test.js \
  -e BASE_URL=http://localhost:3001 \
  -e API_KEY=dev-api-key-change-in-production \
  -e VUS=50 \
  -e DURATION=5m
```

## Variáveis de ambiente

| Variável | Default | Descrição |
|----------|---------|-----------|
| `BASE_URL` | `http://localhost:3001` | URL base da API |
| `API_KEY` | dev key | Header X-API-Key para login |
| `ADMIN_EMAIL` | admin@benchmark.local | Email admin |
| `ADMIN_PASSWORD` | Admin@123456 | Senha admin |
| `ADMIN_JWT` | — | JWT pré-gerado (crud-users.js) |
| `VUS` | 20 | Virtual users (load-test.js) |
| `DURATION` | 2m | Duração do plateau |

## Interpretação

- **P95/P99**: latência percentil — menor é melhor
- **RPS**: requests por segundo — maior é melhor (com error rate baixo)
- **Error rate**: deve ficar < 5% em condições normais

Resultados devem ser registrados em [docs/BENCHMARK_MATRIX.md](../BENCHMARK_MATRIX.md).
