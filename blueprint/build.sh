#!/bin/sh
# Rebuild app.js and app.css from src/. Run from the blueprint folder.
set -e
cd "$(dirname "$0")"
cat src/[0-9]*.js > app.js
cat src/base.css src/extra.css > app.css
node -e "new Function(require('fs').readFileSync('app.js','utf8'))" && echo "app.js OK ($(wc -c < app.js) bytes)"
