#!/bin/sh
set -e

TARGET="${BENCHMARK_TARGET:-node}"
CONF_DIR="/etc/nginx/conf.d"
ACTIVE_CONF="${CONF_DIR}/active-upstream.conf"

rm -f "${CONF_DIR}"/upstream-*.conf 2>/dev/null || true

case "$TARGET" in
  node)  cp /etc/nginx/templates/upstream-node.conf "$ACTIVE_CONF" ;;
  bun)   cp /etc/nginx/templates/upstream-bun.conf "$ACTIVE_CONF" ;;
  go)    cp /etc/nginx/templates/upstream-go.conf "$ACTIVE_CONF" ;;
  rust)  cp /etc/nginx/templates/upstream-rust.conf "$ACTIVE_CONF" ;;
  java)  cp /etc/nginx/templates/upstream-java.conf "$ACTIVE_CONF" ;;
  *)
    echo "Unknown BENCHMARK_TARGET: $TARGET (use node|bun|go|rust|java)"
    exit 1
    ;;
esac

echo "Nginx configured for target: $TARGET"
exec nginx -g 'daemon off;'
