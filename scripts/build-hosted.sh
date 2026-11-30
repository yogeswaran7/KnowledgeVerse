#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p public/hosted
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/hosted/
cp 'samples/Class 5 Science — How Plants Make Food.pdf' public/hosted/plants.pdf
NEXT_PUBLIC_KV_HOSTED=1 NEXT_TELEMETRY_DISABLED=1 npm run build
