# Run Keys2Fitness on Android

Run Expo commands from `K2F/` after completing [project setup](../../README.md#getting-started). Install [Expo Go](https://expo.dev/go) for **SDK 58**, the major version in [`package.json`](../package.json). Keep the Android SDK and emulator outside the repository.

## Physical phone

Run `npm start` and scan the QR code in Expo Go. The phone needs to reach the development computer on the network. If the LAN connection fails, use `npx expo start --tunnel`.

## Emulator

1. Install [Android Studio](https://developer.android.com/studio). Under **SDK Manager**, install the Android SDK, Platform-Tools, Android Emulator, and a system image.
2. Under **Device Manager**, create a virtual phone using that image and start it. For WSL, run Android Studio and the emulator on Windows and Metro in WSL.
3. Run `adb devices`. Once it lists the emulator as `device`, run `npm run android`. If Metro is already running, press `a` in its terminal.

### WSL with a Windows SDK

Use the SDK location shown by Android Studio. For a typical Windows installation, add this to `~/.bashrc`, replacing `YOUR_USERNAME`:

```bash
export WINDOWS_ANDROID_SDK="/mnt/c/Users/YOUR_USERNAME/AppData/Local/Android/Sdk"
export PATH="$WINDOWS_ANDROID_SDK/platform-tools:$WINDOWS_ANDROID_SDK/emulator:$PATH"
```

Run `source ~/.bashrc`, then `adb.exe devices` and `emulator.exe -list-avds`. If Windows lists the device but Expo reports `spawn adb ENOENT`, give Expo a Linux executable named `adb`:

```bash
mkdir -p "$HOME/.android-sdk/platform-tools"
```

Save this script as `~/.android-sdk/platform-tools/adb`:

```bash
#!/usr/bin/env bash
exec "$WINDOWS_ANDROID_SDK/platform-tools/adb.exe" "$@"
```

Run `chmod +x "$HOME/.android-sdk/platform-tools/adb"`. Add these lines **after** `WINDOWS_ANDROID_SDK` in `~/.bashrc`:

```bash
export ANDROID_HOME="$HOME/.android-sdk"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
```

Reload `~/.bashrc` and check `"$ANDROID_HOME/platform-tools/adb" devices`. This shim is for running Expo Go with a Windows emulator. A native Android build needs a full SDK for its build host.

## Package a signed demo APK

The [packaging script](../scripts/package-demo-apk.sh) builds the current **commit**. Commit the app changes you want to distribute first. It uses a temporary checkout, installs the locked npm dependencies, runs Expo prebuild and Gradle `:app:assembleRelease`, and signs the APK. It verifies the package ID, version, demo certificate, and 16 KB alignment before copying the file to the directory you choose.

1. **Set up the build tools.** Use Bash on Linux or WSL, Git, npm, [the project's recommended Node version](../../README.md#prerequisites), and JDK 21. Set `JAVA_HOME` to the JDK and `ANDROID_HOME` to a full **Linux** Android SDK. In SDK Manager install `platform-tools`, `platforms;android-37.0`, `build-tools;37.0.0`, `build-tools;36.0.0`, `ndk;27.1.12297006`, and `cmake;3.22.1`. Accept the SDK licenses. The first build downloads Gradle and dependencies.
2. **Use the existing demo signing key.** The script expects `demo.p12` (alias `k2f-demo`) and its password file `demo.pass` in `$HOME/.local/share/keys2fitness-demo-signing`. If yours are elsewhere, set `K2F_DEMO_SIGNING_DIR` to their directory. Keep both files outside Git. A different key cannot update an installed demo.
3. **Choose the next version and build.** Demo **1.0.7** uses Android version code **8**. For the next update, use a new version name and a higher code. From `K2F/`, for example:

   ```bash
   npm run package:apk -- 1.0.8 9 "/mnt/c/Users/Spencer/Downloads"
   ```

   The output directory must exist. The command leaves earlier APKs in place and prints the new file's SHA-256. If both npm and Gradle caches are populated, `npm --offline run package:apk -- ...` uses those caches.
4. **Install and check the update.** Copy `Keys2Fitness-Demo-1.0.8.apk` to the phone and open it. Tap **Update** if an earlier demo is installed. On a connected emulator or phone, `adb install -r /path/to/Keys2Fitness-Demo-1.0.8.apk` preserves the existing installation. With a Windows ADB executable in WSL, pass `"$(wslpath -w /path/to/Keys2Fitness-Demo-1.0.8.apk)"` as the path. Launch the app without Metro and check the changed screen.

The APK bundles the app for `arm64-v8a` phones and `x86_64` emulators under `com.keys2fitness.demo`. The food diary and coach tips still use in-session demo data. [Expo's local release guide](https://docs.expo.dev/guides/local-app-production/) covers the underlying tools.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Expo Go reports an incompatible SDK | Check the `expo` major in `package.json`. Download the matching Android APK from [expo.dev/go](https://expo.dev/go) and drag it onto the emulator. Uninstalling Expo Go erases on-device demo data. |
| `adb devices` lists no emulator | Start the virtual device in Device Manager and wait for Android to boot. On WSL, check `adb.exe devices` first. |
| The emulator can't reach Metro on port 8081 | With Metro running, try `adb reverse tcp:8081 tcp:8081` and connect Expo Go to `exp://127.0.0.1:8081`. |
| Old routes appear after changing branches | Restart Metro with `npx expo start --clear`. |

For fixture cleanup and recovery before running an Android smoke test, see [smoke test cleanup](smoke-test-cleanup.md).
