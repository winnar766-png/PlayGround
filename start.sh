#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }
export PORT

run_timed() {
  local label="$1"
  shift
  echo "[timing] ${label}"
  /usr/bin/time -p "$@"
}

if [[ -f package-lock.json ]]; then
  run_timed "npm ci" npm ci
else
  run_timed "npm install" npm install
fi

needs_build=false
if [[ ! -f dist/index.html ]]; then
  needs_build=true
elif find src index.html package.json package-lock.json vite.config.js -type f -newer dist/index.html -print -quit 2>/dev/null | grep -q .; then
  needs_build=true
fi
if [[ "$needs_build" == true ]]; then
  run_timed "npm run build" npm run build
fi

run_timed "write deployment metadata" node -e 'const fs=require("node:fs"); const path=require("node:path"); const project=process.cwd(); const out="/home/runner/work/_temp/omgithub-web/deployment-output.json"; fs.mkdirSync(path.dirname(out), {recursive:true}); fs.writeFileSync(out, JSON.stringify({project, directory:path.join(project,"dist")}));'

[[ -f "$PROJECT_DIR/dist/index.html" ]] || { echo "Build output missing: $PROJECT_DIR/dist/index.html" >&2; exit 1; }
echo "Serving $PROJECT_DIR/dist on port $PORT"
run_timed "vite preview server" "$PROJECT_DIR/node_modules/.bin/vite" preview --host 0.0.0.0 --port "$PORT" --strictPort
