#!/usr/bin/env bash
# Installs Piper (offline text-to-speech) and a French voice for Chaque Jour.
# Usage: ./scripts/setup-voice.sh [voice]     (default voice: fr_FR-siwis-medium)
set -euo pipefail

VOICE="${1:-fr_FR-siwis-medium}"
APP_ID="org.chaquejour.app"
VOICES_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/$APP_ID/voices"

# Voice names look like fr_FR-siwis-medium → fr/fr_FR/siwis/medium
LANG_CODE="${VOICE%%-*}"            # fr_FR
REST="${VOICE#*-}"                  # siwis-medium
SPEAKER="${REST%-*}"                # siwis
QUALITY="${REST##*-}"               # medium
FAMILY="${LANG_CODE%%_*}"           # fr
BASE_URL="https://huggingface.co/rhasspy/piper-voices/resolve/main/$FAMILY/$LANG_CODE/$SPEAKER/$QUALITY"

echo "==> Chaque Jour voice setup ($VOICE)"

if ! command -v piper >/dev/null 2>&1 && [ ! -x "$HOME/.local/bin/piper" ]; then
  echo "==> Installing Piper with pipx (you may be asked for your password)"
  if ! command -v pipx >/dev/null 2>&1; then
    sudo apt-get update
    sudo apt-get install -y pipx
  fi
  pipx install piper-tts
  pipx ensurepath >/dev/null || true
else
  echo "==> Piper already installed"
fi

mkdir -p "$VOICES_DIR"
for f in "$VOICE.onnx" "$VOICE.onnx.json"; do
  if [ -s "$VOICES_DIR/$f" ]; then
    echo "==> $f already downloaded"
  else
    echo "==> Downloading $f"
    curl -fL --progress-bar -o "$VOICES_DIR/$f.part" "$BASE_URL/$f"
    mv "$VOICES_DIR/$f.part" "$VOICES_DIR/$f"
  fi
done

PIPER_BIN="$(command -v piper || echo "$HOME/.local/bin/piper")"
echo "==> Testing: « Bonjour, bienvenue dans ta classe de français. »"
OUT="$(mktemp --suffix=.wav)"
echo "Bonjour, bienvenue dans ta classe de français." | "$PIPER_BIN" -m "$VOICES_DIR/$VOICE.onnx" -f "$OUT"
if command -v aplay >/dev/null 2>&1; then aplay -q "$OUT" || true; fi
rm -f "$OUT"

echo
echo "Done. Voice installed in $VOICES_DIR"
echo "Open Chaque Jour → Settings and click « Check audio »."
