#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 - <<'PY'
from pathlib import Path
from base64 import b64decode
Path('studio/source.wav').write_bytes(b64decode(Path('sample.js').read_text().split("'")[1]))
PY
ffmpeg -y -loglevel error -framerate 60 -i studio/frames/%04d.jpg -i studio/source.wav \
 -af 'atrim=start=6:end=9,asetpts=PTS-STARTPTS,afade=in:d=0.03,afade=out:st=2.95:d=0.05,adelay=7800,apad=whole_dur=12' \
 -c:a aac -b:a 128k -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart VoiceQuotes.mp4
cp studio/frames/0240.jpg preview.jpg
