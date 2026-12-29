#!/bin/bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
RESUME="$(cd "$HERE/.." && pwd)"
CHROME="${CHROME:-$(ls -d "$HOME"/.cache/puppeteer/chrome-headless-shell/*/chrome-headless-shell-*/chrome-headless-shell 2>/dev/null | sort | tail -1)}"
[ -x "$CHROME" ] || { echo "chrome-headless-shell not found: run 'npx puppeteer browsers install chrome-headless-shell' or set CHROME"; exit 1; }

build() {
  local dir="$1" name="$2" lang="$3" key="$3-$2"
  local extra=()
  if [ -f "$RESUME/style/$name.css" ] && [ "$name" != "resume" ]; then extra=("$name.css"); fi
  python3 "$HERE/build_html.py" "$RESUME/$dir/$name.md" "$HERE/out/$key.md"
  (cd "$HERE" && pnpm dlx marked@18.4.4 --gfm -i "out/$key.md" -o "out/$key.body.html" >/dev/null 2>&1)
  python3 "$HERE/wrap_html.py" "$HERE/out/$key.body.html" "$RESUME/style" "$HERE/out/$key.html" "$lang" ${extra[@]+"${extra[@]}"}
  "$CHROME" --no-pdf-header-footer --virtual-time-budget=15000 \
    --print-to-pdf="$HERE/out/$key.pdf" "file://$HERE/out/$key.html" >/dev/null 2>&1
  local pages
  pages=$(python3 -c "import re,sys;print(len(re.findall(rb'/Type\s*/Page[^s]',open(sys.argv[1],'rb').read())))" "$HERE/out/$key.pdf")
  cp "$HERE/out/$key.pdf" "$RESUME/$dir/$name.pdf"
  echo "$dir/$name.pdf: $pages page(s)"
}

mkdir -p "$HERE/out"
build Resume resume en
build Resume resume-compact en
build Curriculum resume es
build Curriculum resume-compact es
cp "$RESUME/Resume/resume.pdf" "$RESUME/../landing/Daniel-Hernandez-CV.pdf"
cp "$RESUME/Curriculum/resume.pdf" "$RESUME/../landing/Daniel-Hernandez-CV-ES.pdf"
