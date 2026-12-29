#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist/server dist/.openai dist/drizzle
python3 - <<'PY'
from pathlib import Path
import json
p=Path('web/player.html').read_text()
Path('dist/server/index.js').write_text('const PLAYER_HTML='+json.dumps(p,ensure_ascii=False)+';\n'+Path('worker/index.js').read_text())
PY
cp .openai/hosting.json dist/.openai/hosting.json
cp drizzle/*.sql dist/drizzle/
