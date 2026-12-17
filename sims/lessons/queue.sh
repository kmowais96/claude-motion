#!/bin/sh
# Resumable render queue for the lesson films. Each lesson is cut into 30 s
# chunks; a chunk is written to a temp file and moved into place only when its
# capture finishes, so an interrupted run loses at most the chunks in flight.
# Run several workers at once; rerun the same command to resume.
#   sh sims/lessons/queue.sh <workers> lesson-01 lesson-02 ...
# When every chunk of a lesson is done, the worker that finished it concatenates
# them and muxes public/<lesson>.wav into out/<lesson>.mp4.
set -u
N=$1; shift
Q=out/q
mkdir -p $Q
rm -rf $Q/*/lock-* $Q/*/assemble.lock 2>/dev/null # locks left by a killed run
CH=${CHROMIUM:-/opt/pw-browsers/chromium-1243/chrome-linux64/chrome}

chunks() { # lesson -> "lesson start end" lines
  END=$(python3 -c "import json;print(json.load(open('sims/$1/timeline.json'))['END'])")
  python3 -c "
import math
e=$END; n=math.ceil(e/30-1e-9)
for i in range(n): print('$1', i*30, min((i+1)*30, e))"
}

assemble() { # lesson
  d=$Q/$1
  mkdir $d/assemble.lock 2>/dev/null || return 0
  if [ ! -f out/$1.mp4 ]; then
    ls $d/c*.mp4 | sort | sed "s|^|file '$PWD/|; s|$|'|" > $d/list.txt
    ffmpeg -nostdin -loglevel error -y -f concat -safe 0 -i $d/list.txt -c copy $d/silent.mp4 &&
    ffmpeg -nostdin -loglevel error -y -i $d/silent.mp4 -i public/$1.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest out/$1.tmp.mp4 &&
    mv out/$1.tmp.mp4 out/$1.mp4 && echo "$(date +%T) DONE $1" >> $Q/log.txt
  fi
  rmdir $d/assemble.lock
}

worker() {
  for L in "$@"; do chunks $L; done | while read L A B; do
    d=$Q/$L; mkdir -p $d
    c=$(printf 'c%05d' $A)
    [ -f $d/$c.mp4 ] && continue
    mkdir $d/lock-$c 2>/dev/null || continue
    echo "$(date +%T) start $L $A-$B" >> $Q/log.txt
    if CHROMIUM=$CH nice node sims/capture.mjs $L --size 1920x1080 --dpr 1 --fps 30 --from $A --to $B --out $d/tmp-$c.mp4 < /dev/null > $d/$c.log 2>&1 \
      && ffprobe -v error $d/tmp-$c.mp4 >/dev/null 2>&1; then
      mv $d/tmp-$c.mp4 $d/$c.mp4; rm -rf $d/tmp-$c-frames
    else
      echo "$(date +%T) FAIL $L $A-$B" >> $Q/log.txt; rm -f $d/tmp-$c.mp4
    fi
    rmdir $d/lock-$c
    # the lesson is complete when every chunk exists
    total=$(chunks $L | wc -l); have=$(ls $d/c*.mp4 2>/dev/null | wc -l)
    [ "$total" = "$have" ] && assemble $L
  done
}

i=0
while [ $i -lt $N ]; do worker "$@" & i=$((i+1)); sleep 20; done
wait
