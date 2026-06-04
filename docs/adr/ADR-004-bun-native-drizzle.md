# ADR-004: Bun.js — Bun.serve nativo + Drizzle

## Status
Aceito

## Contexto
Bun.js deve usar servidor HTTP puro (`Bun.serve`) sem framework, para medir performance nativa do runtime.

## Decisão
- **Runtime:** Bun 1.x (latest stable)
- **HTTP:** `Bun.serve` com router manual
- **ORM:** Drizzle ORM (mais popular no ecossistema Bun/TS)
- **Validação:** Zod (paridade com Node)
- **Testes:** Bun test nativo
- **Porta:** 3002
- **Database:** `benchmark_bun`

## Consequências
- Router manual exige mais código que Fastify, mas isola performance do runtime
- Drizzle migrations em `drizzle/`
- TypeScript strict mode
