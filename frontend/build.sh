#!/usr/bin/env bash
# Mismo build que Workers Builds: lockfile congelado y sin .env (los secretos solo existen en el Worker).
set -euo pipefail

IMAGE="inflatco-frontend"

docker image inspect "$IMAGE" >/dev/null 2>&1 || docker build --target dev -t "$IMAGE" .

docker run --rm $( [ -t 0 ] && echo "-it" ) \
  -u "$(id -u):$(id -g)" \
  -e HOME=/tmp \
  -v "$PWD/app":/app \
  $( [ -f app/.env ] && echo "-v /dev/null:/app/.env:ro" ) \
  "$IMAGE" \
  sh -c 'bun install --frozen-lockfile && bun run build'
