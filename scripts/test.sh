#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd host && python3 build.py && for f in test/*.test.mjs; do node "$f"; done)
(cd player && bash scripts/build.sh && node scripts/validate-artifact.mjs && node test/game.test.mjs)
