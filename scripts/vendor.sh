#!/bin/sh
# Rebuilds assets/vendor from the pinned npm packages: npm ci && npm run vendor
set -e
cd "$(dirname "$0")/.."

bundle() {
  npx esbuild --bundle --minify --format=esm --target=es2022 \
    --define:process.env.NODE_ENV='"production"' \
    --legal-comments=inline --outfile="assets/vendor/$1"
}

echo "export { animate } from 'motion/mini'; export { spring } from 'motion'; import 'number-flow';" | bundle core.js
echo "export { DragDropManager, PointerSensor, KeyboardSensor, Feedback, Accessibility } from '@dnd-kit/dom'; export { Sortable } from '@dnd-kit/dom/sortable';" | bundle dnd.js

cp node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2 assets/fonts/gabarito.woff2

{
  echo "Third-party code and fonts bundled in assets/."
  for p in motion number-flow @dnd-kit/dom @fontsource-variable/gabarito; do
    printf '\n\n==== %s ====\n\n' "$p"
    cat "node_modules/$p"/LICENSE*
  done
} > assets/vendor/LICENSES.txt
