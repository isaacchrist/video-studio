#!/usr/bin/env bash
# Re-render only the seconds that changed and stitch them into the last full render.
# Usage: scripts/splice.sh <entry.ts> <CompId> <master.mp4> <from_s> <to_s> <out.mp4>
# Pick from/to at scene edges (the <At from to> of the changed scene), a little wide.
# Video and audio are decoded and re-encoded in one pass, so the joins are frame-exact
# with no AAC gap; unchanged parts lose a little each pass (crf 16, fine for a few edits).
# A change that moves timing for the whole video (new cut, new clip) needs a full render.
set -euo pipefail
ENTRY="$1"; ID="$2"; MASTER="$3"; FROM="$4"; TO="$5"; OUT="$6"
cd "$(dirname "$0")/.."
FPS=30
A=$(python3 -c "print(round($FROM*$FPS))"); B=$(python3 -c "print(round($TO*$FPS)-1)")
N=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$MASTER" | tr -dc 0-9)
mkdir -p _local/splice; PART="_local/splice/part-$A-$B.mp4"
# Remotion bundles copy public/ into RAM-backed /tmp: clear stale ones first.
pgrep -f "[r]emotion (render|still)" >/dev/null || rm -rf /tmp/remotion-webpack-bundle-* /tmp/remotion-v4-* 2>/dev/null || true
npx remotion render "$ENTRY" "$ID" "$PART" --frames="$A-$B" --codec h264 --crf 16 --concurrency 3 --timeout 180000 --log=error
V=""; L=""; n=0
if [ "$A" -gt 0 ]; then
  V+="[0:v]trim=end_frame=$A,setpts=PTS-STARTPTS[v0];[0:a]atrim=end=$(python3 -c "print($A/$FPS)"),asetpts=PTS-STARTPTS[a0];"; L+="[v0][a0]"; n=$((n+1))
fi
V+="[1:v]setpts=PTS-STARTPTS[v1];[1:a]asetpts=PTS-STARTPTS[a1];"; L+="[v1][a1]"; n=$((n+1))
if [ $((B+1)) -lt "$N" ]; then
  V+="[0:v]trim=start_frame=$((B+1)),setpts=PTS-STARTPTS[v2];[0:a]atrim=start=$(python3 -c "print(($B+1)/$FPS)"),asetpts=PTS-STARTPTS[a2];"; L+="[v2][a2]"; n=$((n+1))
fi
ffmpeg -v error -y -i "$MASTER" -i "$PART" -filter_complex "${V}${L}concat=n=$n:v=1:a=1[v][a]" -map "[v]" -map "[a]" \
  -frames:v "$N" -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -r $FPS -c:a aac -b:a 192k "$OUT"
echo "-> $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s; frames $A-$B re-rendered)"
