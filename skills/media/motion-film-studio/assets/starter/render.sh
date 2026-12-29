#!/bin/zsh
# ./render.sh draft|master <workDir> <out.mp4>   draft: 960x540, 1 sample a frame. master: full size, 4 samples a frame.
set -e; cd "${0:a:h}"; MODE=$1; W=${2:a}; OUT=${3:a}; mkdir -p "$W/p" "${OUT:h}"; rm -f "$W"/p/*(N)
FREE=$(df -k . | awk 'NR==2{print $4}'); [ $FREE -lt 2500000 ] && { echo "Less than 2.5 GB free. Free some space, then render."; exit 1; }
F=$(node -p "Math.round(require('./film.config.json').seconds*60)")
if [ "$MODE" = master ]; then S=4; X=(--scale=1 --crf=8); else S=1; X=(--scale=0.5 --crf=18); fi
export REMOTION_SUB=$S; npx remotion bundle src/index.ts --out-dir="$W/b" --log=error >/dev/null; K=3; T=$((F*S)); L=$(( (T+K-1)/K )); pids=(); P0=$((3000+RANDOM%5000))
for i in 0 1 2; do e=$((i*L+L-1)); [ $e -ge $T ] && e=$((T-1)); npx remotion render "$W/b" Film "$W/p/$i.mp4" --frames=$((i*L))-$e --concurrency=3 $X --muted --port=$((P0+i)) --log=error > "$W/p/$i.log" 2>&1 & pids+=($!); done
for q in $pids; do wait $q || { cat "$W"/p/*.log; exit 1; }; done
printf "file '%s'\n" "$W"/p/{0,1,2}.mp4 > "$W/p/l.txt"
if [ $S = 1 ]; then VF="format=yuv420p"; else VF="tmix=frames=$S,select='eq(mod(n\,$S)\,$((S-1)))',setpts=N/(60*TB),format=yuv420p"; fi
A=(-f lavfi -i anullsrc=r=48000:cl=stereo); [ -f audio/master.wav ] && A=(-i audio/master.wav)
ffmpeg -v error -y -f concat -safe 0 -i "$W/p/l.txt" $A -map 0:v -map 1:a -vf "$VF" -r 60 -frames:v $F -c:v libx264 -preset slow -crf 14 -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -ar 48000 -t $((F/60.0)) -movflags +faststart "$OUT"
[ -s "$OUT" ] && rm -f "$W"/p/*.mp4(N)
