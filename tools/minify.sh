#!/bin/sh
# Regenerates the minified CSS/JS that the HTML pages load.
#
# The pages reference css/*.min.css and js/*.min.js. After editing any of the
# source files below, run this script from the repository root and commit the
# regenerated .min files together with the source:
#
#   sh tools/minify.sh
#
# Requires Node.js (uses esbuild through npx; nothing is installed in the repo).
set -e
cd "$(dirname "$0")/.."

npx --yes esbuild@0.24.2 \
  css/util.css css/main.css css/seo-content.css \
  js/main.js js/slick-custom.js js/scripts.js js/inquiry-form.js \
  --minify --log-level=warning \
  --outbase=. --outdir=. \
  --out-extension:.css=.min.css --out-extension:.js=.min.js

echo "Minified files updated:"
ls -l css/*.min.css js/*.min.js
