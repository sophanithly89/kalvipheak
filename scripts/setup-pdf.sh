#!/bin/sh
# SETUP_GUIDE.md → docs/SETUP_GUIDE.pdf (ត្រូវការ Google Chrome និង Node ≥ 22; អ៊ីនធឺណិតសម្រាប់ពុម្ពអក្សរ Kantumruy Pro)
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
node scripts/guide-pdf/setup2html.js SETUP_GUIDE.md "$T/setup.html"
node scripts/guide-pdf/print.js "$T/setup.html" "$PWD/docs/SETUP_GUIDE.pdf"
rm -rf "$T"
