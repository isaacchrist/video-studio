#!/usr/bin/env bash
# Cut a [start,end] segment out of a recording (a fumble, a 404, a wrong turn)
# and re-join cleanly, normalized to constant frame rate. Find the exact bounds
# with contact-sheet.sh first.
#
# Usage: scripts/cut-segment.sh <in> <out> <cut_start_s> <cut_end_s> [fps=60]
set -euo pipefail

IN="${1:?usage: cut-segment.sh <in> <out> <cut_start_s> <cut_end_s> [fps=60]}"
OUT="${2:?}"; CS="${3:?}"; CE="${4:?}"; FPS="${5:-60}"

ffmpeg -y -i "$IN" -filter_complex \
  "[0:v]trim=0:${CS},setpts=PTS-STARTPTS[a];[0:v]trim=${CE},setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v]" \
  -map "[v]" -r "$FPS" -fps_mode cfr -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p "$OUT" -loglevel error

echo "→ $OUT (removed ${CS}s–${CE}s)"
