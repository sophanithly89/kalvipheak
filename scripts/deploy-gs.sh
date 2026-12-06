#!/usr/bin/env bash
# Deploy Code.gs ទៅ Apps Script ជា New version លើ deployment ដដែល (តំណ /exec មិនប្តូរ)
# ត្រូវការ៖ clasp (npm i -g @google/clasp), clasp login, Apps Script API = On
set -euo pipefail
cd "$(dirname "$0")/.."

# Deployment ID យកពីតំណ /exec ក្នុង index.html (អថេរ API)
DEPLOY_ID=$(grep -o 'script.google.com/macros/s/[A-Za-z0-9_-]*/exec' index.html | head -1 | cut -d/ -f4)
[ -n "$DEPLOY_ID" ] || { echo "រកមិនឃើញតំណ /exec ក្នុង index.html" >&2; exit 1; }

DESC="${1:-git $(git rev-parse --short HEAD 2>/dev/null || echo local) $(date '+%Y-%m-%d %H:%M')}"

echo "▶ តេស្ត Code.gs (tests/)"
node tests/test.js >/dev/null && node tests/ocr.js >/dev/null || { echo "❌ តេស្តបរាជ័យ — មិន deploy (រត់ node tests/test.js មើលលម្អិត)" >&2; exit 1; }
echo "▶ clasp push (Code.gs, appsscript.json)"
clasp push --force
echo "▶ New version → deployment ${DEPLOY_ID:0:12}…"
clasp deploy --deploymentId "$DEPLOY_ID" --description "$DESC"
echo "✅ Deploy Code.gs រួចរាល់៖ $DESC"
