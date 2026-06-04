FROM rust:alpine AS builder

WORKDIR /app

RUN apk add --no-cache musl-dev openssl-dev pkgconfig

COPY Cargo.toml ./
COPY migrations ./migrations/
COPY src ./src/

RUN cargo build --release

FROM alpine:3.20 AS runner

WORKDIR /app

RUN apk add --no-cache ca-certificates wget && \
    addgroup -g 1001 -S app && \
    adduser -u 1001 -S app -G app

COPY --from=builder /app/target/release/rust-axum /app/rust-axum
COPY --from=builder /app/target/release/seed /app/seed
COPY --from=builder /app/migrations /app/migrations

USER app

EXPOSE 3004

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3004/api/v1/health || exit 1

CMD ["/app/rust-axum"]
