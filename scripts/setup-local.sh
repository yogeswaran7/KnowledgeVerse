#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
python_bin="${PYTHON:-python3}"
"$python_bin" -c 'import sys; assert sys.version_info >= (3,11), "Choose Python 3.11+ using the PYTHON environment variable."'
"$python_bin" -m venv .venv
.venv/bin/python -m pip install -r requirements.lock
npm ci --no-audit --no-fund
echo "KnowledgeVerse is ready. Start it with npm run dev."
