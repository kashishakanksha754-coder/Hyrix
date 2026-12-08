#!/bin/zsh
# usage: engine-run.sh  "name|w,h|query|wait|eval" ...
S=/private/tmp/claude-501/-Users-kashish-hyrix-new-website--ak/accdf231-dc03-4e6f-9098-82e92f9621f5/scratchpad
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
python3 -m http.server -d "/Users/kashish/hyrix new website -ak/site" 8101 > $S/server.log 2>&1 &
SP=$!
"$C" --headless=new --hide-scrollbars --user-data-dir=$S/engine-cdp --remote-debugging-port=9333 about:blank > /dev/null 2>&1 &
CP=$!
python3 -c 'import time;time.sleep(2)'
for spec in "$@"; do
  IFS='|' read -r name size q wait ev <<< "$spec"
  node $S/cdp-shot.mjs 9333 $S/engine-$name.png $size "http://localhost:8101/$q" ${wait:-3000} "$ev"
done
kill $CP $SP
