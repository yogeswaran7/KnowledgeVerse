#!/bin/bash
# Optional runner on a separate port. Reuses already downloaded weights.
set -eu
cd "$(dirname "$0")/.."
runner="${OLLAMA_BIN:-$(command -v ollama || true)}"
if [ -z "$runner" ]; then
  for candidate in .local/tools/ollama/*/libexec/ollama; do
    if [ -x "$candidate" ]; then runner="$candidate"; break; fi
  done
fi
if [ ! -x "$runner" ]; then echo 'Install Ollama first (see docs/VOICE.md).' >&2; exit 1; fi
if [ -d "$PWD/.local/models/ollama" ]; then export OLLAMA_MODELS="${OLLAMA_MODELS:-$PWD/.local/models/ollama}"; fi
export OLLAMA_HOST=127.0.0.1:11436 OLLAMA_NO_CLOUD=1 OLLAMA_NOHISTORY=1
export LLAMA_ARG_DEVICE=none LLAMA_ARG_N_GPU_LAYERS=0 LLAMA_ARG_OP_OFFLOAD=0
exec "$runner" serve
