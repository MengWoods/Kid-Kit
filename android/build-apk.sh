#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Android/Sdk}}"
bt="$sdk/build-tools/${ANDROID_BUILD_TOOLS:-36.0.0}"
platform="$sdk/platforms/${ANDROID_PLATFORM:-android-37.0}/android.jar"
if [[ -z "${JAVA_HOME:-}" && -x "$HOME/android-studio/jbr/bin/javac" ]]; then
  export JAVA_HOME="$HOME/android-studio/jbr"
fi
java_bin="${JAVA_HOME:+$JAVA_HOME/bin/}"
keystore="${LITTLE_TOOLBOX_KEYSTORE:-$HOME/.android/debug.keystore}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex" android/out

npm run build
"$bt/aapt2" compile --dir android/res -o "$work/res.zip"
"$bt/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  --version-code 15 --version-name 1.4.0 -o "$work/unsigned.apk" "$work/res.zip"
"${java_bin}javac" --release 11 -classpath "$platform" -d "$work/classes" \
  android/src/net/littletoolbox/app/MainActivity.java
"${java_bin}jar" cf "$work/classes.jar" -C "$work/classes" .
"$bt/d8" --min-api 24 --lib "$platform" --output "$work/dex" "$work/classes.jar"

python3 - "$work" <<'PY'
from pathlib import Path
import sys
import zipfile

build = Path(sys.argv[1])
with zipfile.ZipFile(build / "unsigned.apk", "a", zipfile.ZIP_DEFLATED) as apk:
    for dex in sorted((build / "dex").glob("classes*.dex")):
        apk.write(dex, dex.name)
    for asset in sorted(Path("dist").rglob("*")):
        if asset.is_file() and asset.name != "sw.js":
            apk.write(asset, "assets/web/" + asset.relative_to("dist").as_posix())
PY

"$bt/zipalign" -f -p 4 "$work/unsigned.apk" "$work/aligned.apk"
if [[ ! -f "$keystore" && -z "${LITTLE_TOOLBOX_KEYSTORE:-}" ]]; then
  mkdir -p "$(dirname "$keystore")"
  "${java_bin}keytool" -genkeypair -keystore "$keystore" -storepass android -keypass android \
    -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 10000
fi

export LITTLE_TOOLBOX_STORE_PASS="${LITTLE_TOOLBOX_STORE_PASS:-android}"
export LITTLE_TOOLBOX_KEY_PASS="${LITTLE_TOOLBOX_KEY_PASS:-android}"
"$bt/apksigner" sign --ks "$keystore" --ks-key-alias "${LITTLE_TOOLBOX_KEY_ALIAS:-androiddebugkey}" \
  --ks-pass env:LITTLE_TOOLBOX_STORE_PASS --key-pass env:LITTLE_TOOLBOX_KEY_PASS \
  --out "$work/signed.apk" "$work/aligned.apk"
"$bt/apksigner" verify --verbose "$work/signed.apk"
"$bt/zipalign" -c 4 "$work/signed.apk"
cp "$work/signed.apk" android/out/KidKit.apk
