#!/bin/zsh
# usage: production/qa/run.sh <outdir> "name|w,h|query|waitMs|evalJS" ...
OUT=$1; shift; mkdir -p $OUT
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
python3 -m http.server -d "$ROOT/site" 8191 > $OUT/server.log 2>&1 &
SP=$!
"$C" --headless=new --hide-scrollbars --autoplay-policy=no-user-gesture-required --user-data-dir=$OUT/.chrome --remote-debugging-port=9391 about:blank > /dev/null 2>&1 &
CP=$!
python3 -c '
import time,urllib.request
for _ in range(60):
    try:
        urllib.request.urlopen("http://127.0.0.1:9391/json/version",timeout=1); break
    except Exception: time.sleep(0.5)
'
for spec in "$@"; do
  IFS='|' read -r name size q wait ev <<< "$spec"
  node "$ROOT/production/qa/cdp-shot.mjs" 9391 $OUT/$name.png $size "http://localhost:8191/$q" ${wait:-3000} "$ev"
done
kill $CP $SP
