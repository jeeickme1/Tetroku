#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bt=${BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}
jar=${ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-35/android.jar}
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out/classes" dist
"$bt/aapt2" compile --dir res -o "$out/res.zip"
"$bt/aapt2" link -I "$jar" --manifest AndroidManifest.xml -A assets -o "$out/base.apk" "$out/res.zip"
java com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$jar" -d "$out/classes" src/*.java
"$bt/d8" --min-api 26 --lib "$jar" --output "$out" "$out"/classes/de/jeeick/tetroku/*.class
zip -qj "$out/base.apk" "$out/classes.dex"
"$bt/zipalign" -f 4 "$out/base.apk" "$out/app.apk"
key=${KEYSTORE:-$PWD/debug.keystore}
if [[ -z ${KEYSTORE:-} ]]; then
 export STORE_PASS=android
 if [[ ! -f $key ]]; then
  mkdir -p "$(dirname "$key")"
  keytool -genkeypair -keystore "$key" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug"
 fi
fi
version=$(grep -oE 'android:versionName="[0-9.]+"' AndroidManifest.xml | cut -d'"' -f2)
apk="dist/Tetroku-$version.apk"
"$bt/apksigner" sign --ks "$key" --ks-pass env:STORE_PASS --out "$apk" "$out/app.apk"
"$bt/apksigner" verify --verbose "$apk"
