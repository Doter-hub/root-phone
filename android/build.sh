#!/usr/bin/env bash
# compila e firma l'app: build.sh [indirizzo del PC]   (senza Gradle: solo gli strumenti di Google in ~/.local/share/android-build)
set -euo pipefail; cd "$(dirname "$0")"
D=~/.local/share/android-build; T=$D/build-tools; P=$D/platform/android.jar; export JAVA_HOME=$D/jdk PATH=$D/jdk/bin:$PATH
V=$(( $(date +%s) / 60 - 29000000 )); H=${1:-$(tailscale status --json | jq -r '.Self.DNSName|rtrimstr(".")')}; K=~/.config/root-phone/firma.jks; O=$(mktemp -d); trap 'rm -rf "$O"' EXIT
[[ $H =~ ^[a-z0-9.-]+$ ]]; mkdir -p "$O"/{res/values,res/mipmap-xxxhdpi,gen,cls,dex}; cp -r res/. "$O/res/"
echo "<resources><string name=\"host\" translatable=\"false\">$H</string><string name=\"versione\" translatable=\"false\">$V</string></resources>" > "$O/res/values/host.xml"; cp ~/.local/share/root-phone/icona-192.png "$O/res/mipmap-xxxhdpi/icona.png"; mkdir -p "$O/res/drawable-xhdpi"; cp ~/.local/share/root-phone/badge.png "$O/res/drawable-xhdpi/sagoma.png"
if [[ ! -s $K ]]; then (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > "$K.pass"; keytool -genkeypair -keystore "$K" -storepass:file "$K.pass" -alias root -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Root" 2>/dev/null); chmod 600 "$K"; fi
"$T/aapt2" compile --dir "$O/res" -o "$O/r.zip"
"$T/aapt2" link -I "$P" --manifest AndroidManifest.xml --java "$O/gen" --min-sdk-version 26 --target-sdk-version 34 --version-code "$V" --version-name "1.$V" -o "$O/a.apk" "$O/r.zip"
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$P:$T/core-lambda-stubs.jar" -d "$O/cls" $(find src "$O/gen" -name '*.java')
"$T/d8" --release --lib "$P" --min-api 26 --output "$O/dex" $(find "$O/cls" -name '*.class'); python3 -c "import sys,zipfile; zipfile.ZipFile(sys.argv[1],'a',zipfile.ZIP_DEFLATED).write(sys.argv[2],'classes.dex')" "$O/a.apk" "$O/dex/classes.dex"
"$T/zipalign" -f 4 "$O/a.apk" "$O/b.apk"; "$T/apksigner" sign --ks "$K" --ks-pass "file:$K.pass" --out "$O/root.apk" "$O/b.apk"; "$T/apksigner" verify --min-sdk-version 26 "$O/root.apk"
install -m644 "$O/root.apk" "${OUT:-$HOME/.local/share/root-phone/root.apk}"; [[ -n ${OUT:-} ]] || echo "$V" > ~/.local/share/root-phone/root.apk.versione; echo "ok: $(stat -c %s "$O/root.apk") byte, versione 1.$V"
