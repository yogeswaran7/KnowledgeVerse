#!/bin/bash
# Run browser checks against a disposable database and server.
set -eu
cd "$(dirname "$0")/.."
qa_dir=$(mktemp -d)
export LINGUA_DB="$qa_dir/qa.sqlite"
export KNOWLEDGEVERSE_DB="$LINGUA_DB"
export KV_BROWSER_QA="$(basename "$qa_dir")"
export TEST_URL="http://127.0.0.1:${QA_PORT:-8117}"
export LIVE_TUTOR=0
.venv/bin/python -m uvicorn tests.qa_app:app --host 127.0.0.1 --port "${QA_PORT:-8117}" --no-access-log >"$qa_dir/server.log" 2>&1 &
qa_pid=$!
cleanup() { kill "$qa_pid" 2>/dev/null || true; wait "$qa_pid" 2>/dev/null || true; rm -rf "$qa_dir"; }
trap cleanup EXIT
for i in {1..60}; do
  if ! kill -0 "$qa_pid" 2>/dev/null; then cat "$qa_dir/server.log"; exit 1; fi
  if curl -fsS "$TEST_URL/qa/identity" 2>/dev/null | grep -Fq "$KV_BROWSER_QA"; then break; fi
  sleep 0.25
done
npm run test:browser
