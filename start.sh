#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

run_timed() {
  printf '[timing] %s\n' "$*" >&2
  /usr/bin/time -p "$@"
}

run_timed npm ci --no-audit --no-fund
run_timed npm run build

: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to the worker metadata directory}"
run_timed mkdir -p "$OPENCODE_WEB_DIR"
PROJECT_DIR="$PROJECT_DIR" DIST_DIR="$PROJECT_DIR/dist" run_timed node --input-type=module -e 'import { writeFileSync } from "node:fs"; const project = process.env.PROJECT_DIR; const directory = process.env.DIST_DIR; writeFileSync(`${process.env.OPENCODE_WEB_DIR}/deployment-output.json`, JSON.stringify({ project, directory }));'

# Serve the built static site without host filtering on the worker's preview domain.
# Keep the server in the foreground so the controller can supervise it.
run_timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
