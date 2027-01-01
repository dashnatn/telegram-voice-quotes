#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 studio/mix.py
python3 - <<'PY'
from pathlib import Path
from base64 import b64decode
assert all(Path(f'studio/take/{n:04}.jpg').is_file() for n in range(816))
Path('studio/source.wav').write_bytes(b64decode(Path('sample.js').read_text().split("'")[1]))
PY
ffmpeg -y -loglevel error -framerate 60 -i studio/take/%04d.jpg -i studio/source.wav -i studio/typing.wav \
 -filter_complex '[1:a]atrim=start=6:end=9,asetpts=PTS-STARTPTS,afade=in:d=0.03,afade=out:st=2.95:d=0.05,volume=7dB,adelay=9400[clip];[2:a][clip]amix=inputs=2:duration=first:normalize=0[a]' \
 -map 0:v -map '[a]' -c:a aac -b:a 128k -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart VoiceQuotes.mp4
cp studio/take/0409.jpg preview.jpg
