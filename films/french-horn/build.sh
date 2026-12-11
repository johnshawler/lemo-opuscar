#!/bin/sh
# The French Horn: rebuild the film from source. Run from anywhere; the library root is two levels up.
#   sh films/french-horn/build.sh            voice → check → events → mix → render → mux
#   SKIP_VOICE=1 sh films/french-horn/build.sh   reuse voice/*.wav
# Needs the library's setup (sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice music) and ffmpeg ≥ 6.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=$(cd "$HERE/../.." && pwd); cd "$LIB"
PY=.venv/bin/python; [ -x "$PY" ] || PY=python3
REL=${HERE#$LIB/}
case "$(uname -s)" in Darwin) : "${LEMO_ANGLE:=metal}";; *) : "${LEMO_ANGLE:=swiftshader}";; esac; export LEMO_ANGLE

if [ -z "$SKIP_VOICE" ]; then
  $PY core/tts/tts.py "$REL/voice/lines.json" "$REL/voice"
  $PY core/tts/asr_check.py "$REL/voice/lines.json" "$REL/voice" --lang en
fi
node core/render/events.mjs "$REL"                       # sound and subtitle events from the page's timeline
$PY "$REL/audio/mix.py"                                   # score + foley + voice → audio/mix.wav (−14 LUFS, ≤ −1.8 dBTP)
$PY - "$REL" <<'PYEOF'
import json, sys
d = sys.argv[1]; ev = json.load(open(f'{d}/events.json'))['ev']
json.dump([{'t0': e['t'], 't1': e['t1'], 'text': e['text']} for e in ev if e['type'] == 'sub'], open(f'{d}/subtitles_cues.json', 'w'), ensure_ascii=False, indent=1)
PYEOF
$PY core/render/srt.py "$REL/subtitles_cues.json" "$REL/subtitles_en.srt"
node core/render/video.mjs "$REL" --workers "${WORKERS:-3}" --out "$REL/out/video.mp4"
# mux: the mix is already mastered, so no loudnorm here; no grain (flat vector style)
ffmpeg -y -v error -i "$REL/out/video.mp4" -i "$REL/audio/mix.wav" -map 0:v -map 1:a \
  -vf "fps=24,format=yuv420p" -c:v libx264 -preset slow -crf 19 -tune animation -movflags +faststart \
  -c:a aac -b:a 256k -ar 48000 -shortest "$REL/the-french-horn.mp4"
node core/render/still.mjs "$REL" 89.5 --out "$REL/out" --prefix poster_ --q nosubs && cp "$REL/out/poster_89.5.jpg" "$REL/poster.jpg"
ffmpeg -hide_banner -nostats -i "$REL/the-french-horn.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary
echo "→ $REL/the-french-horn.mp4"
