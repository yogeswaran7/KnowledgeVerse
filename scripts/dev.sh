#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if [ -f .env.local ]; then set -a; source .env.local; set +a; fi
if [ ! -x .venv/bin/python ]; then
  bash scripts/setup-local.sh
fi
export NEXT_TELEMETRY_DISABLED=1
npm run build
exec .venv/bin/python -m uvicorn services.voice.main:app --host 127.0.0.1 --port "${PORT:-8015}" --no-access-log
