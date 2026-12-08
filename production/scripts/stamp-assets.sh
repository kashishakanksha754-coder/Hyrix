#!/usr/bin/env bash
# Cache-busting: stamps every local css/js reference in site/index.html with ?v=<build id>, so browsers can never mix
# old and new files after a deploy. Run before every deploy (re-stamping replaces the previous stamp).
set -euo pipefail
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
V="${1:-$(date +%Y%m%d%H%M%S)}"
F="$HERE/site/index.html"
perl -pi -e 's{((?:src|href)="(?:js|css)/[A-Za-z0-9_.-]+\.(?:js|css))(?:\?v=[0-9A-Za-z]+)?"}{$1?v='"$V"'"}g' "$F"
echo "stamped v=$V:"; grep -oE '(js|css)/[A-Za-z0-9_.-]+\.(js|css)\?v=[0-9A-Za-z]+' "$F"
