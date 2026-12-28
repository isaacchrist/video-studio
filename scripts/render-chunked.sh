#!/usr/bin/env bash
# Fast, resumable Remotion render: the video is cut into chunks rendered in parallel, on the Intel
# GPU (Vulkan, about 1.6x faster per worker than software) plus optional CPU workers, then joined.
# Finished chunks are kept, so a stopped render (or a laptop sleep) resumes where it left off, and a
# re-run with unchanged code reuses everything. The soundtrack is muxed from a WAV you pass in
# (much faster than letting Remotion render audio).
#
#   scripts/render-chunked.sh <entry.ts> <CompositionId> <out.mp4> [audio.wav]
#
#   GPU_JOBS=3   workers drawing on the GPU, from the start of the video
#   CPU_JOBS=1   workers drawing in software, from the end (raise when nothing else is running)
#   SCALE=1      0.5 for a half-size preview      CRF=20   quality (lower = bigger, better)
#   CHUNK=900    frames per chunk (30 s at 30 fps)
#   KEY_EXTRA=   extra text folded into the cache key (e.g. a hash of image assets the code reads)
# Cache: out/.chunks/<CompositionId>-<key>/ (key = hash of the bundled code + KEY_EXTRA + SCALE).
set -euo pipefail
ENTRY=${1:?entry}; COMP=${2:?composition id}; OUT=${3:?out.mp4}; AUDIO=${4:-}
cd ~/video-studio
GPU_JOBS=${GPU_JOBS:-3}; CPU_JOBS=${CPU_JOBS:-1}; SCALE=${SCALE:-1}; CRF=${CRF:-20}; CHUNK=${CHUNK:-900}
BUNDLE=out/.bundle-$COMP
rm -rf "$BUNDLE"
npx remotion bundle "$ENTRY" --out-dir "$BUNDLE" --log=error >/dev/null
KEY=$( (cat "$BUNDLE"/*.js; echo "${KEY_EXTRA:-}|$SCALE|$CRF") | sha1sum | cut -c1-10)
CH=out/.chunks/$COMP-$KEY
mkdir -p "$CH"
TOTAL=$(npx remotion compositions "$BUNDLE" 2>/dev/null | awk -v c="$COMP" '$1==c {print $4}')
[ -n "$TOTAL" ] || { echo "composition $COMP not found"; exit 1; }
echo "$COMP: $TOTAL frames, chunks in $CH ($(ls "$CH" | grep -c '^[0-9]*\.mp4$' || true) cached)"

chunk() {  # chunk <first> <last> <gl>
  local f="$CH/$(printf %06d "$1").mp4"
  [ -s "$f" ] && return 0
  mkdir "$f.lock" 2>/dev/null || return 0   # another worker has it
  npx remotion render "$BUNDLE" "$COMP" "$f.$3.tmp.mp4" --frames="$1-$2" --codec h264 --crf "$CRF" \
    --scale "$SCALE" --concurrency 1 --gl="$3" --timeout 120000 --muted --log=error \
    && mv "$f.$3.tmp.mp4" "$f"
  rm -rf "$f.lock" "$f.$3.tmp.mp4"
}
export -f chunk; export BUNDLE COMP CH SCALE CRF
rm -rf "$CH"/*.lock "$CH"/*.tmp.mp4   # leftovers from a stopped run
ranges() { seq 0 "$CHUNK" $((TOTAL - 1)) | awk -v c="$CHUNK" -v t="$TOTAL" '{e=$1+c-1; if(e>t-1)e=t-1; print $1, e}'; }
pids=()
[ "$GPU_JOBS" -gt 0 ] && { ranges | xargs -P "$GPU_JOBS" -n 2 bash -c 'chunk "$0" "$1" vulkan' & pids+=($!); }
[ "$CPU_JOBS" -gt 0 ] && { ranges | tac | xargs -P "$CPU_JOBS" -n 2 bash -c 'chunk "$0" "$1" swiftshader' & pids+=($!); }
for p in "${pids[@]}"; do wait "$p" || true; done
n=$(ranges | wc -l); have=$(ls "$CH" | grep -c '^[0-9]*\.mp4$' || true)
[ "$have" -eq "$n" ] || { echo "only $have of $n chunks rendered; re-run to finish"; exit 1; }

ls "$CH"/[0-9]*.mp4 | sed "s|^|file '$PWD/|; s|$|'|" > "$CH/list.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$CH/list.txt" -c copy "$CH/video.mp4"
if [ -n "$AUDIO" ]; then
  ffmpeg -loglevel error -y -i "$CH/video.mp4" -i "$AUDIO" -c:v copy -c:a aac -b:a 192k -shortest "$OUT"
else
  cp "$CH/video.mp4" "$OUT"
fi
rm -rf "$BUNDLE"
echo "done: $OUT"
