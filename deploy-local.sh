#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
find . -name "._*" -delete
rm -rf .vercel/output
vercel build --prod --yes
find .vercel/output -name "._*" -delete
vercel deploy --prebuilt --prod --yes --scope xiwebdesign
