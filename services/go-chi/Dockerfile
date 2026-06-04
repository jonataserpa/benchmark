FROM golang:1.23-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git ca-certificates
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /server ./cmd/server
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /seed ./cmd/seed

FROM golang:1.23-alpine AS runner
WORKDIR /app
RUN apk add --no-cache ca-certificates wget && \
    addgroup -g 1001 -S app && adduser -u 1001 -S app -G app
COPY --from=builder /server /app/server
COPY --from=builder /seed /app/seed
COPY migrations /app/migrations
USER app
EXPOSE 3003
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3003/api/v1/health || exit 1
CMD ["/app/server"]
