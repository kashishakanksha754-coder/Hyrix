#!/usr/bin/env bash
# Joins production/clips/c1.mp4 … c7.mp4 into one seamless, scroll-scrubbable film for the website.
#
#   ./scripts/build-film.sh            # uses production/clips/
#   ./scripts/build-film.sh some/dir   # uses another folder of c1..c7.mp4
#
# Output (in site/assets/video/):
#   film-1080.mp4  desktop  (1920x1080, short keyframe interval so scrubbing is smooth)
#   film-720.mp4   phones   (1280x720)
#   poster.jpg     first frame, shown while the video loads
#   film.json      exact start time of every clip, so the site's beats line up with the footage
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"           # production/
ROOT="$(cd "$HERE/.." && pwd)"                       # project root
CLIPS="${1:-$HERE/clips}"
OUT="$ROOT/site/assets/video"
TMP="$HERE/.build"
SRC_FPS=24                                            # PixVerse clips are 24 fps
FPS=60                                                # output: motion-interpolated to 60 fps for butter-smooth playback
XF=10                                                 # frames of blend at each join (1/6 s)

FFMPEG="$(command -v ffmpeg || true)"
FFPROBE="$(command -v ffprobe || true)"
TOOLS="$HERE/tools/node_modules"
[ -z "$FFMPEG" ]  && FFMPEG="$TOOLS/ffmpeg-static/ffmpeg"
if [ -z "$FFPROBE" ]; then
  ARCH="$(uname -m)"; [ "$ARCH" = "x86_64" ] && ARCH=x64
  FFPROBE="$TOOLS/ffprobe-static/bin/darwin/$ARCH/ffprobe"
fi
[ -x "$FFMPEG" ]  || { echo "ffmpeg not found. Run: (cd production/tools && npm install)"; exit 1; }
[ -x "$FFPROBE" ] || { echo "ffprobe not found. Run: (cd production/tools && npm install)"; exit 1; }

N=0; for i in 1 2 3 4 5 6 7; do [ -f "$CLIPS/c$i.mp4" ] && N=$i || break; done
[ "$N" -ge 1 ] || { echo "No clips found in $CLIPS (expected c1.mp4 … c7.mp4)"; exit 1; }
[ "$N" -eq 7 ] || echo "⚠️  Only c1..c$N found. Building a partial film (the site still works)."

rm -rf "$TMP"; mkdir -p "$TMP" "$OUT"

# 1) Normalise every clip: same size and colour format, a gentle sharpen after upscaling, then
#    motion-compensated interpolation from 24 to 60 fps (smooth at any playback speed). All clips run in parallel.
#    Clips 2..N lose their first frame, which is the duplicate of the previous clip's last frame.
for i in $(seq 1 "$N"); do
  TRIM=""; [ "$i" -gt 1 ] && TRIM="trim=start_frame=1,setpts=PTS-STARTPTS,"
  ( "$FFMPEG" -v error -y -i "$CLIPS/c$i.mp4" -an \
    -vf "${TRIM}fps=$SRC_FPS,scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,unsharp=5:5:0.45:5:5:0,minterpolate=fps=$FPS:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,setsar=1,format=yuv420p" \
    -c:v libx264 -preset slow -crf 14 "$TMP/n$i.mp4" && echo "normalised + interpolated c$i" ) &
done
wait
for i in $(seq 1 "$N"); do [ -s "$TMP/n$i.mp4" ] || { echo "❌ clip c$i failed to process"; exit 1; }; done

# 2) Read the real durations and chain the clips with short blends (xfade).
dur() { "$FFPROBE" -v error -show_entries format=duration -of csv=p=0 "$1"; }
XFS=$(awk "BEGIN{print $XF/$FPS}")
INPUTS=(); FILTER=""; PREV="[0:v]"; OFFSET=0; STARTS="0"
for i in $(seq 1 "$N"); do INPUTS+=(-i "$TMP/n$i.mp4"); done
for i in $(seq 2 "$N"); do
  D=$(dur "$TMP/n$((i-1)).mp4")
  OFFSET=$(awk "BEGIN{print $OFFSET + $D - $XFS}")
  STARTS="$STARTS,$(awk "BEGIN{printf \"%.3f\", $OFFSET + $XFS/2}")"
  LBL="[v$i]"
  FILTER="$FILTER${PREV}[$((i-1)):v]xfade=transition=fade:duration=$XFS:offset=$OFFSET$LBL;"
  PREV="$LBL"
done

if [ "$N" -gt 1 ]; then
  "$FFMPEG" -v error -y "${INPUTS[@]}" -filter_complex "${FILTER%;}" -map "$PREV" -c:v libx264 -preset slow -crf 14 "$TMP/joined.mp4"
else
  cp "$TMP/n1.mp4" "$TMP/joined.mp4"
fi
TOTAL=$(dur "$TMP/joined.mp4")

# 3) Web encodes. A keyframe every 12 frames (0.2 s at 60 fps) and no B-frames make scroll-scrubbing smooth in every browser.
ENC=(-an -c:v libx264 -profile:v high -pix_fmt yuv420p -g 12 -keyint_min 12 -sc_threshold 0 -bf 0 -movflags +faststart)
"$FFMPEG" -v error -y -i "$TMP/joined.mp4" "${ENC[@]}" -preset slow -crf 23 -tune film "$OUT/film-1080.mp4"
"$FFMPEG" -v error -y -i "$TMP/joined.mp4" -vf "scale=1280:720:flags=lanczos" "${ENC[@]}" -preset slow -crf 25 -tune film "$OUT/film-720.mp4"
"$FFMPEG" -v error -y -i "$TMP/joined.mp4" -frames:v 1 -q:v 3 "$OUT/poster.jpg"

printf '{\n  "duration": %s,\n  "clipStarts": [%s]\n}\n' "$TOTAL" "$STARTS" > "$OUT/film.json"
rm -rf "$TMP"

echo
echo "✅ Film built: $N clip(s), ${TOTAL}s"
ls -lh "$OUT" | awk 'NR>1{print "   "$5"  "$9}'
echo "Open site/index.html (or run: npx serve site) and scroll."
