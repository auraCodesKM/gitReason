#!/bin/sh
# Rebuilds client/public/simulator from a pinned Breakscale commit (MIT) plus the
# files in this folder. Only needed after changing this folder or the pin; the
# output is committed, so a normal client build does not run this.
set -eu
PIN=4468890cab262f8feef771f1611dad8f01c5e4f7
HERE=$(cd "$(dirname "$0")" && pwd)
OUT="$HERE/../public/simulator"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

cd "$TMP"
git init -q
git fetch -q --depth 1 https://github.com/workersio/breakscale.git "$PIN"
git checkout -q FETCH_HEAD
npx -y bun@1 install --frozen-lockfile --ignore-scripts
mkdir gitreason
cp "$HERE"/*.ts "$HERE"/*.tsx "$HERE"/*.css "$HERE"/index.html gitreason/

# GitReason's wording and node shape. Storage keys and file formats stay as they are.
find src \( -name '*.ts' -o -name '*.tsx' \) ! -name '*.test.*' -exec perl -pi -e '
  s/\bBreakscale\b/GitReason/g;
  s/Can you break it\?/Chaos test/g;
  s/Find the problem/Find bottleneck/g;
  s/What just happened/Event log/g;
' {} +
perl -pi -e 's/const NODE_R = 6;/const NODE_R = 14;/' src/components/Canvas.tsx
perl -pi -e 's/\.\.\.\(phone \|\| barCompact$/...(false/; s/\.\.\.\(phone \|\| barCompact\b/...(false/' src/App.tsx
# The hidden star counter would still call the GitHub API on every load.
perl -pi -e 's/^    if \(failedRecently\(Date\.now\(\)\)\) return;/    return;/' src/useGithubStars.ts

node "$HERE/ai-kinds.mjs"

npx vite build --config gitreason/vite.config.ts

rm -rf "$OUT"
cp -R gitreason/dist "$OUT"
# The MIT licence requires this notice to ship with the code.
cp LICENSE "$OUT/LICENSE.txt"
cp public/fonts/Caveat/OFL.txt "$OUT/FONT-LICENSE.txt"
