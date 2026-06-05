# Benchmark Monorepo — Makefile

.PHONY: help up down up-all test-all seed-all bootstrap-node bootstrap-go
.PHONY: up-node up-bun up-go up-rust up-java
.PHONY: migrate-node db-status-node
.PHONY: seed-node seed-bun seed-go seed-rust seed-java
.PHONY: test-node test-bun test-go test-rust test-java
.PHONY: k6-node k6-bun k6-go k6-rust k6-java
.PHONY: nginx-node nginx-bun nginx-go nginx-rust nginx-java

COMPOSE := docker compose
K6_COMPOSE := docker compose -f infra/k6/docker-compose.k6.yml
-include .env
API_KEY ?= dev-api-key-change-in-production
CPU_LIMIT ?= 0.5
VUS ?= 20
DURATION ?= 2m

help:
	@echo "Benchmark Monorepo — comandos disponíveis:"
	@echo ""
	@echo "  make up-node          Sobe postgres + node-fastify (migrations automáticas)"
	@echo "  make bootstrap-node   up-node + aguarda healthy + seed admin (tudo de uma vez)"
	@echo "  make bootstrap-go     up-go + aguarda healthy + seed admin (tudo de uma vez)"
	@echo "  make up-bun           Sobe postgres + bun-native"
	@echo "  make up-go            Sobe postgres + go-chi"
	@echo "  make up-rust          Sobe postgres + rust-axum"
	@echo "  make up-java          Sobe postgres + java-spring"
	@echo "  make up-all           Sobe todos os serviços"
	@echo "  make down             Para todos os containers"
	@echo ""
	@echo "  make migrate-node     Roda prisma migrate deploy no container"
	@echo "  make db-status-node   Lista tabelas e usuários no benchmark_node"
	@echo "  make seed-node        Seed admin + JWT (node)"
	@echo "  make test-node        Testes unitários (node)"
	@echo "  make k6-node          Load test k6 — cria usuários (node, porta 3001)"
	@echo "  make k6-crud-node     CRUD curto (3 VUs, 60s)"
	@echo ""
	@echo "  make nginx-node       Nginx LB + 2 réplicas node (porta 8080)"
	@echo "  make nginx-bun        Nginx LB + 2 réplicas bun"
	@echo "  (idem nginx-go, nginx-rust, nginx-java)"
	@echo ""
	@echo "Variáveis: CPU_LIMIT=0.5  API_KEY=...  BASE_URL=..."

# --- Docker Compose ---
up-node:
	$(COMPOSE) --profile node up -d --build

up-bun:
	$(COMPOSE) --profile bun up -d --build

up-go:
	$(COMPOSE) --profile go up -d --build

up-rust:
	$(COMPOSE) --profile rust up -d --build

up-java:
	$(COMPOSE) --profile java up -d --build

up-all:
	$(COMPOSE) --profile all up -d --build

down:
	$(COMPOSE) --profile all down
	docker compose -f docker-compose.nginx.yml --profile node --profile bun --profile go --profile rust --profile java down 2>/dev/null || true

# --- Bootstrap (migrations + seed) ---
bootstrap-node: up-node
	@echo "Aguardando benchmark-node ficar healthy..."
	@until docker ps --filter name=benchmark-node --filter health=healthy -q | grep -q .; do sleep 2; done
	@$(MAKE) seed-node

bootstrap-go: up-go
	@echo "Aguardando benchmark-go ficar healthy..."
	@until docker ps --filter name=benchmark-go --filter health=healthy -q | grep -q .; do sleep 2; done
	@$(MAKE) seed-go

migrate-node:
	@echo "Migrations Prisma no container..."
	docker exec benchmark-node npx prisma migrate deploy

db-status-node:
	@echo "=== Tabelas (benchmark_node) ==="
	docker exec benchmark-postgres psql -U benchmark -d benchmark_node -c "\dt"
	@echo "=== Usuários ==="
	docker exec benchmark-postgres psql -U benchmark -d benchmark_node -c "SELECT id, email, role, created_at FROM users;"

# --- Seeds ---
seed-node:
	@if docker ps --format '{{.Names}}' | grep -q '^benchmark-node$$'; then \
		echo "Seed no container benchmark-node..."; \
		docker exec benchmark-node node dist/infrastructure/database/seed.js; \
	else \
		echo "Container ausente — seed local (host)..."; \
		cd services/node-fastify && npm run db:seed; \
	fi

seed-bun:
	@if docker ps --format '{{.Names}}' | grep -q '^benchmark-bun$$'; then \
		echo "Seed no container benchmark-bun..."; \
		docker exec benchmark-bun bun run db:seed; \
	else \
		echo "Container ausente — seed local (host)..."; \
		cd services/bun-native && bun run db:seed; \
	fi

seed-go:
	@if docker ps --format '{{.Names}}' | grep -q '^benchmark-go$$'; then \
		echo "Seed no container benchmark-go..."; \
		docker exec benchmark-go /app/seed; \
	else \
		echo "Container ausente — seed local (host)..."; \
		cd services/go-chi && go run ./cmd/seed; \
	fi

seed-rust:
	@if docker ps --format '{{.Names}}' | grep -q '^benchmark-rust$$'; then \
		echo "Seed no container benchmark-rust..."; \
		docker exec benchmark-rust /app/seed; \
	else \
		echo "Container ausente — seed local (host)..."; \
		cd services/rust-axum && cargo run --bin seed; \
	fi

seed-java:
	docker exec benchmark-java java -jar /app/app.jar --seed 2>/dev/null || \
	echo "Run seed via Spring Boot SeedRunner on startup or docker exec"

# --- Tests ---
test-node:
	cd services/node-fastify && npm test

test-bun:
	cd services/bun-native && bun test

test-go:
	cd services/go-chi && go test ./...

test-rust:
	cd services/rust-axum && cargo test

test-java:
	cd services/java-spring && JAVA_HOME=$${JAVA_HOME:-/usr/lib/jvm/java-26-openjdk} ./mvnw test -q

test-all: test-node test-bun test-go test-rust test-java

# --- k6 Load Tests ---
# Recrie o serviço após mudar RATE_LIMIT_MAX: make up-node
k6-node:
	$(K6_COMPOSE) run --rm k6 run /scripts/load-test.js \
		-e BASE_URL=http://localhost:3001 \
		-e API_KEY=$(API_KEY) \
		-e VUS=$(VUS) \
		-e DURATION=$(DURATION)

k6-crud-node:
	$(K6_COMPOSE) run --rm k6 run /scripts/crud-users.js \
		-e BASE_URL=http://localhost:3001 \
		-e API_KEY=$(API_KEY) \
		-e VUS=$(VUS) \
		-e DURATION=$(DURATION)

k6-bun:
	$(K6_COMPOSE) run --rm k6 run /scripts/load-test.js \
		-e BASE_URL=http://localhost:3002 \
		-e API_KEY=$(API_KEY)

k6-go:
	$(K6_COMPOSE) run --rm k6 run /scripts/load-test.js \
		-e BASE_URL=http://localhost:3003 \
		-e API_KEY=$(API_KEY)

k6-rust:
	$(K6_COMPOSE) run --rm k6 run /scripts/load-test.js \
		-e BASE_URL=http://localhost:3004 \
		-e API_KEY=$(API_KEY)

k6-java:
	$(K6_COMPOSE) run --rm k6 run /scripts/load-test.js \
		-e BASE_URL=http://localhost:3005 \
		-e API_KEY=$(API_KEY)

k6-health:
	$(K6_COMPOSE) run --rm k6 run /scripts/health.js \
		-e BASE_URL=$(BASE_URL)

# --- Nginx Load Balancer ---
nginx-node:
	BENCHMARK_TARGET=node CPU_LIMIT=$(CPU_LIMIT) \
		docker compose -f docker-compose.nginx.yml --profile node up -d --build

nginx-bun:
	BENCHMARK_TARGET=bun CPU_LIMIT=$(CPU_LIMIT) \
		docker compose -f docker-compose.nginx.yml --profile bun up -d --build

nginx-go:
	BENCHMARK_TARGET=go CPU_LIMIT=$(CPU_LIMIT) \
		docker compose -f docker-compose.nginx.yml --profile go up -d --build

nginx-rust:
	BENCHMARK_TARGET=rust CPU_LIMIT=$(CPU_LIMIT) \
		docker compose -f docker-compose.nginx.yml --profile rust up -d --build

nginx-java:
	BENCHMARK_TARGET=java CPU_LIMIT=$(CPU_LIMIT) \
		docker compose -f docker-compose.nginx.yml --profile java up -d --build

nginx-down:
	docker compose -f docker-compose.nginx.yml down
