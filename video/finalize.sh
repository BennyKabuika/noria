#!/usr/bin/env bash
# Muxes the soundtrack, encodes the web version and extracts the poster into public/video/.
set -euo pipefail
cd "$(dirname "$0")"
dest=../public/video
mkdir -p "$dest"
# Web version: H.264 High, 1080p60, +faststart so it starts playing before it is fully downloaded.
ffmpeg -y -loglevel error -i out/noria-demo-silent.mp4 -i out/soundtrack.wav \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 22 -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart -shortest "$dest/noria-demo.mp4"
# Poster: the first example's finished answer (shown before playback starts).
ffmpeg -y -loglevel error -ss 20.4 -i out/noria-demo-silent.mp4 -frames:v 1 -q:v 3 "$dest/noria-demo-poster.jpg"
ls -lh "$dest"
