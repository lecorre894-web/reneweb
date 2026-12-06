#!/usr/bin/env bash
set -euo pipefail
ROOT="$PWD"
mkdir -p gamer/proofs
git clone --depth=1 --recursive https://github.com/dciabrin/ngdevkit-examples "$RUNNER_TEMP/rg-neo-examples"
cd "$RUNNER_TEMP/rg-neo-examples"
git rev-parse HEAD | tee "$ROOT/gamer/proofs/neo-source.txt"
dpkg-query -W ngdevkit ngdevkit-gngeo | tee -a "$ROOT/gamer/proofs/neo-source.txt"
autoreconf -iv
./configure
# Build the documented examples (open source homebrew, no commercial images).
make -j2
cd 01-helloworld
make -n gngeo | tail -15
export SDL_AUDIODRIVER=dummy
export RG_PROOF="$ROOT/gamer/proofs"
xvfb-run -a -s '-screen 0 1024x768x24' bash -c '
 set -eu
 make gngeo >"$RG_PROOF/neo-gngeo.log" 2>&1 &
 pid=$!
 trap "kill $pid 2>/dev/null || true" EXIT
 for n in $(seq 1 30); do
   window=$(xdotool search --onlyvisible --name "GnGeo|gngeo|Neo.Geo" 2>/dev/null | tail -1 || true)
   if [ -n "$window" ]; then break; fi
   sleep 1
 done
 test -n "$window"
 sleep 4
 import -window "$window" "$RG_PROOF/neo-helloworld.png"
 identify "$RG_PROOF/neo-helloworld.png"
 colors=$(identify -format "%k" "$RG_PROOF/neo-helloworld.png")
 echo "RG_NEO_NATIVE_CAPTURE colors=$colors window=$window"
 test "$colors" -gt 4
 '
echo 'RG_NEO_NATIVE_PROOF: screenshot captured; visual inspection required to distinguish game output from emulator UI; not FBNeo integration.'
