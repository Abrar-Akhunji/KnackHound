#!/bin/zsh
# new_film.sh <new folder> <style: paper-theatre|single-take|type-machine|isometric-machine|one-line|liquid|print-riot|night-studio>
set -e; D=${1:a}; K=${0:a:h:h:h}; ST="$K/motion-$2/assets"; [ -d "$ST" ] || { echo "Style skill motion-$2 not found beside motion-film-studio"; exit 1; }
[ -e "$D" ] && { echo "$D already exists. Choose a new folder."; exit 1; }
mkdir -p "${D:h}"; cp -R "$K/motion-film-studio/assets/starter" "$D"; mkdir -p "$D/public/fonts"; cp "$ST"/fonts/* "$D/public/fonts/"; cp "$ST/fonts.json" "$D/fonts.json"; cp "$ST/film.js" "$D/src/film.js"; cp "$ST/score.py" "$D/audio/score.py"; cp "$K/motion-film-studio/assets/starter/logo-placeholder.svg" "$D/public/logo.svg"
cd "$D" && npm install --no-audit --no-fund --loglevel=error && echo "Ready: $D"
