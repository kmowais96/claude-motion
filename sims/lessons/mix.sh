#!/bin/sh
# Voice + ambient beds → mastered lesson audio (-14 LUFS, true peak under -1.5 dBTP).
#   sh sims/lessons/mix.sh <talk audio> <t0> <t1> <offset s> <sfx.wav> <out.wav>
# The talk slice t0..t1 gets a 70 Hz high-pass and starts <offset> seconds in;
# the beds sit under it at their own level (rendered at -24 LUFS).
set -e
SRC=$1; T0=$2; T1=$3; OFF=$4; SFX=$5; OUT=$6
TMP=$(mktemp -d)
D=$(python3 -c "print($T1-$T0)")
MS=$(python3 -c "print(int($OFF*1000))")
ffmpeg -v error -y -ss "$T0" -t "$D" -i "$SRC" -af "highpass=f=70,afade=t=out:st=$(python3 -c "print($D-0.3)"):d=0.3,adelay=${MS}|${MS}" -ar 48000 -ac 2 "$TMP/voice.wav"
ffmpeg -v error -y -i "$TMP/voice.wav" -i "$SFX" -filter_complex "[1:a]volume=-3dB[s];[0:a][s]amix=inputs=2:duration=longest:normalize=0[m]" -map "[m]" -ar 48000 "$TMP/mix.wav"
J=$(ffmpeg -hide_banner -i "$TMP/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
get() { echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$TMP/mix.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=192000,alimiter=limit=0.84:level=false,aresample=48000" -ar 48000 "$OUT"
rm -rf "$TMP"
ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tail -2
