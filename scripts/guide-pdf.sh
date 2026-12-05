#!/bin/sh
# USER_GUIDE.md → docs/USER_GUIDE.pdf (ត្រូវការ Google Chrome និង Node ≥ 22; អ៊ីនធឺណិតសម្រាប់ពុម្ពអក្សរ Kantumruy Pro)
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
node scripts/guide-pdf/md2pdf.js USER_GUIDE.md "$T/guide.html"
node scripts/guide-pdf/print.js "$T/guide.html" "$PWD/docs/USER_GUIDE.pdf"
rm -rf "$T"
