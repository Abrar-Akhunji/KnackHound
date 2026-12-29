#!/bin/zsh
# Gain to -14 LUFS, then an oversampled limiter so true peak stays below -1 dBTP. No dynamic levelling, so quiet moments stay quiet.
cd "${0:a:h}"; I(){ ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/ I:/{v=$2} END{print v}'; }
G=$(( -14 - $(I mix_raw.wav) )); for n in 1 2 3; do ffmpeg -v error -y -i mix_raw.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=80:level=disabled,aresample=48000" -c:a pcm_s24le master.wav; G=$(( G - 14 - $(I master.wav) )); done
ffmpeg -hide_banner -i master.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|LRA|Peak):"
