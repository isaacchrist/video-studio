#!/usr/bin/env bash
# Mix a cleaned VO over a music bed that ducks under the voice, fades in/out,
# and runs the full video length. Final mix normalized to -14 LUFS (social).
# Pad the VO is handled internally so the music tail plays past the last word.
#
# Usage: scripts/mix-audio.sh <vo.wav> <music> <out.wav> <total_seconds> [music_db=-20]
set -euo pipefail

VO="${1:?usage: mix-audio.sh <vo.wav> <music> <out.wav> <total_seconds> [music_db]}"
MUSIC="${2:?}"; OUT="${3:?}"; DUR="${4:?}"; DB="${5:--20}"
FOUT="$(python3 -c "print(max(0, $DUR - 2))")"

ffmpeg -y -i "$VO" -i "$MUSIC" -filter_complex "
[0:a]aformat=channel_layouts=stereo,apad=whole_dur=${DUR},asplit=2[vo1][vo2];
[1:a]atrim=0:${DUR},asetpts=PTS-STARTPTS,volume=${DB}dB,afade=t=in:st=0:d=1.5,afade=t=out:st=${FOUT}:d=2[bed];
[bed][vo2]sidechaincompress=threshold=0.05:ratio=6:attack=12:release=320[duck];
[vo1][duck]amix=inputs=2:normalize=0:duration=longest[mix];
[mix]loudnorm=I=-14:TP=-1.5:LRA=11[out]
" -map "[out]" -ac 2 -ar 48000 -c:a pcm_s16le "$OUT" -loglevel error

echo "→ $OUT (${DUR}s, music ${DB}dB ducked under VO)"
