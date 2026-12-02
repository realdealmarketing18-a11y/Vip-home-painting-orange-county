#!/usr/bin/env bash
# One-step setup of the film tools for a fresh work session.
#   bash orange-county-sales-page/before-after-film/tools/setup.sh
# Installs into ~/filmtools (sessions reset, so run this each time):
#   FFmpeg       cut, crop, mix the voiceover in   (system package)
#   auto-editor  trims dead air out of the voiceover take
#   WhisperX     word-timed captions from the voiceover (its speech model downloads from huggingface.co)
#   Real-ESRGAN  4x upscale for a soft photo or frame (x4plus weights via spandrel)
set -euo pipefail
T="${FILMTOOLS:-$HOME/filmtools}"
command -v ffmpeg >/dev/null || { sudo apt-get update -y && sudo apt-get install -y ffmpeg; } || apt-get install -y ffmpeg
python3 -m venv "$T"
"$T/bin/pip" install -q --upgrade pip
"$T/bin/pip" install -q whisperx auto-editor spandrel pillow
mkdir -p "$T/models"
W="$T/models/RealESRGAN_x4plus.pth"
[ -s "$W" ] || curl -sSL -o "$W" https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth
echo "Film tools ready in $T"
