#!/usr/bin/env bash
# Clean a voiceover take: high-pass (kill rumble) → FFT denoise → gentle
# compression → normalize to -16 LUFS (social standard). Optionally trim to N
# seconds (drops trailing silence). NOTE: this cannot remove room reverb - if
# the take sounds like an empty room, re-record in a soft space instead.
#
# Usage: scripts/clean-vo.sh <in-audio> <out.wav> [trim_seconds]
set -euo pipefail

IN="${1:?usage: clean-vo.sh <in> <out.wav> [trim_seconds]}"
OUT="${2:?usage: clean-vo.sh <in> <out.wav> [trim_seconds]}"
TRIM="${3:-}"

CHAIN="highpass=f=80,afftdn=nr=12:nf=-25,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=180,loudnorm=I=-16:TP=-1.5:LRA=11"

if [ -n "$TRIM" ]; then
  ffmpeg -y -i "$IN" -af "$CHAIN" -t "$TRIM" -ar 48000 -ac 1 -c:a pcm_s16le "$OUT" -loglevel error
else
  ffmpeg -y -i "$IN" -af "$CHAIN" -ar 48000 -ac 1 -c:a pcm_s16le "$OUT" -loglevel error
fi

ffmpeg -i "$OUT" -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume"
echo "→ $OUT"
