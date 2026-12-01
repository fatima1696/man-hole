#!/usr/bin/env bash
# bash scripts/prepare-voice.sh public/voice-raw.mp3 public/voice.mp3 [tempo]
# 1. cuts the leading silence so the first word lands on frame 1 (the references start speaking at 0.0-0.05 s)
# 2. optional tempo (1.0-1.15 stays natural) to reach ~3.0 words/s over the whole video
# 3. loudness to about -16 LUFS, which sits comfortably under platform normalisation
set -euo pipefail
IN="${1:?input audio}"
OUT="${2:-public/voice.mp3}"
TEMPO="${3:-1.0}"
FF="ffmpeg"
command -v ffmpeg >/dev/null 2>&1 || FF="npx remotion ffmpeg"
$FF -y -i "$IN" \
  -af "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,atempo=${TEMPO},loudnorm=I=-16:TP=-1.5:LRA=11" \
  -ar 44100 -ac 2 "$OUT"
echo "Wrote $OUT. Check it:  python analyze_voice.py $OUT --words <word count>   (see references/voice-spec.md for targets)"
