#!/usr/bin/env bash
# scarica JDK e strumenti Android (circa 320 MB) in ~/.local/share/android-build, controllando le impronte. Usarli vuol dire accettare la licenza dell'SDK di Google
set -euo pipefail; D=${1:-$HOME/.local/share/android-build}; [[ -e $D/build-tools ]] && { echo "ci sono gia': $D"; exit 0; }
mkdir -p "$D"; B=$(mktemp -d "$D/dl.XXXX"); trap 'rm -rf "$B"' EXIT; cd "$B"
g() { curl -fsSL --retry 3 -o "$2" "$1"; echo "$4  $2" | "$3" -c -; }
g https://dl.google.com/android/repository/build-tools_r34-linux.zip bt.zip sha1sum d6d58e0c6925a9e4d9a541e84cd1f405c2f9d2a9 & P=$!
g https://dl.google.com/android/repository/platform-34-ext7_r03.zip pl.zip sha1sum 1f2e9478d6a7601425ceaa553311dc43191f103d & Q=$!
g https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_x64_linux_hotspot_17.0.21.1_2.tar.gz jdk.tgz sha256sum 0b0ac5eab6db6abaec68c9913bcddb31321e5da411c45073d520d9c125e6f7b4
wait $P; wait $Q
mkdir jdk; tar xzf jdk.tgz -C jdk --strip-components=1; unzip -q bt.zip -d bt; unzip -q pl.zip -d pl; mv jdk "$D/jdk"; mv pl/* "$D/platform"; mv bt/* "$D/build-tools"; echo "pronti in $D"
