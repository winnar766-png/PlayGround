#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the browser capture runtime}"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project}"

mkdir -p "$CAPTURE_DIR"
CAPTURE_DIR="$(cd "$CAPTURE_DIR" && pwd -P)"
export CAPTURE_DIR
case "$CAPTURE_DIR" in
  "$PROJECT_DIR"|"$PROJECT_DIR"/*)
    echo "CAPTURE_DIR must be outside the project directory." >&2
    exit 1
    ;;
esac
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-#c}"
export CAPTURE_START_SELECTOR="${CAPTURE_START_SELECTOR:-#start}"
export CAPTURE_AUTO_START="${CAPTURE_AUTO_START:-true}"
export CAPTURE_STRICT=1

echo "[timing] browser capture (desktop + mobile)"
cd "$PROJECT_DIR"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
