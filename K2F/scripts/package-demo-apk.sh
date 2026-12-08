#!/usr/bin/env bash
set -euo pipefail

fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ $# == 3 ]] || fail 'Usage: npm run package:apk -- VERSION VERSION_CODE OUTPUT_DIRECTORY'
version=$1 code=$2
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail 'Use a version such as 1.0.7.'
[[ $code =~ ^[1-9][0-9]{0,9}$ ]] && (( code <= 2100000000 )) || fail 'Use an Android version code between 1 and 2100000000.'
[[ -d $3 ]] || fail 'Choose an existing output directory.'
output="$(realpath -- "$3")/Keys2Fitness-Demo-$version.apk"
[[ ! -e $output && ! -L $output ]] || fail "File already exists: $output"

tools="${ANDROID_HOME:?Set ANDROID_HOME to the full Linux Android SDK}/build-tools/37.0.0"
export ANDROID_SDK_ROOT="$ANDROID_HOME" PATH="${JAVA_HOME:?Set JAVA_HOME to JDK 21}/bin:$PATH"
[[ -x $JAVA_HOME/bin/java && -x $tools/apksigner && -x $tools/zipalign ]] || fail 'Check JAVA_HOME and Android Build Tools 37.0.0.'
signing=$(realpath -- "${K2F_DEMO_SIGNING_DIR:-$HOME/.local/share/keys2fitness-demo-signing}")
[[ -r $signing/demo.p12 && -r $signing/demo.pass ]] || fail 'Set K2F_DEMO_SIGNING_DIR to the directory containing the existing demo.p12 and demo.pass.'

repo=$(git rev-parse --show-toplevel)
commit=$(git rev-parse HEAD)
work=$(mktemp -d "${TMPDIR:-/tmp}/k2f-apk.XXXXXX")
trap 'rm -rf -- "$work"' EXIT
printf 'Building demo %s (code %s) from commit %s\n' "$version" "$code" "$commit"
git -C "$repo" archive "$commit" K2F | tar -x -C "$work"
cd "$work/K2F"

# Apply demo identity only in the build copy; keep the normal Expo project configuration.
node - "$version" "$code" <<'JS'
const fs = require('node:fs');
const app = require('./app.json');
app.expo.name = 'Keys2Fitness Demo';
app.expo.version = process.argv[2];
Object.assign(app.expo.android, { package: 'com.keys2fitness.demo', versionCode: Number(process.argv[3]) });
fs.writeFileSync('app.json', JSON.stringify(app, null, 2));
JS

export CI=1 EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1
export EXPO_PUBLIC_ACCOUNT_LOGIN=0 EXPO_PUBLIC_FIREBASE_EMULATORS=0
npm ci --include=dev --no-audit --no-fund
./node_modules/.bin/expo prebuild --platform android --no-install
gradle_flags=()
if [[ ${npm_config_offline:-false} == true ]]; then gradle_flags+=(--offline); fi
NODE_ENV=production ./android/gradlew -p android :app:assembleRelease --build-cache --max-workers=3 \
  -PreactNativeArchitectures=arm64-v8a,x86_64 -Pandroid.enableMinifyInReleaseBuilds=false "${gradle_flags[@]}"

signed="$work/demo.apk"
"$tools/apksigner" sign --ks "$signing/demo.p12" --ks-type PKCS12 --ks-key-alias k2f-demo \
  --ks-pass "file:$signing/demo.pass" --v4-signing-enabled false --out "$signed" android/app/build/outputs/apk/release/app-release.apk
certs=$("$tools/apksigner" verify --print-certs "$signed")
demo_cert=37435da451536ae40b3a6d0f3bf9bb496b38329ce82a58f551074e2ed3b45a3b
[[ $certs == *"certificate SHA-256 digest: $demo_cert"* ]] || fail 'The APK signer does not match the installed Keys2Fitness demo.'
manifest=$("$tools/aapt2" dump badging "$signed")
[[ $manifest == "package: name='com.keys2fitness.demo' versionCode='$code' versionName='$version' "* ]] || fail 'The APK package or version does not match the requested release.'
"$tools/zipalign" -c -P 16 4 "$signed"
node -e 'const fs = require("node:fs"); fs.copyFileSync(process.argv[1], process.argv[2], fs.constants.COPYFILE_EXCL)' "$signed" "$output"
sha256sum "$output"
