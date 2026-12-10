# KidKit

Small tools for big discoveries.

KidKit is an offline PWA for doing everyday routines, brushing teeth together, and starting real-world play. It stores family data in the current browser.

## Run locally

Use Node.js 24 and TypeScript 6 (the `tsc` command). No runtime packages or external assets are needed.

```sh
npm run dev
npm run typecheck
npm run lint
npm test
```

Open http://127.0.0.1:4173. `npm run build` generates the static site in `dist/`. Serve that directory over HTTPS for installation away from localhost. The first successful online load installs the offline cache. Chromium can install from its browser menu. On iOS, use Safari’s Add to Home Screen.

Press and hold **Settings** in the bottom navigation to enter parent mode. Under **Puzzle pictures**, choose a picture for each routine or let it change daily. The **Gentle sounds** setting controls tool and task sounds. While parent mode is open, individual tool pages also expose customization. Export a backup from Settings to keep a copy beyond the browser’s local storage.

Timers recover from saved deadlines when the app returns to the foreground. Browser suspension or a locked screen can delay sounds.

See [product](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), and [roadmap](docs/ROADMAP.md).

## Browser checks

The Playwright suite in `e2e/` covers routine completion and restore, persistent timer state, and an offline reload on phone and tablet viewports. In an environment with npm access, install and run it with:

```sh
npm install --no-save @playwright/test
npx playwright install chromium
npm run test:e2e
```

## Install on Android

Copy [KidKit.apk](android/out/KidKit.apk) to an Android 7.0 or newer device with an up-to-date Android System WebView. Open it from the phone's Files app and allow installs from that source if Android prompts you. Open **KidKit** from the app drawer. The APK bundles the web build for offline use and stores its data in the Android app. Use a Family backup JSON to move data from a browser installation.

To rebuild, run `./android/build-apk.sh` with the Android SDK, JDK, and web build tools installed. The APK is written to `android/out/KidKit.apk`. This sideload build uses the local debug key by default. Keep the same signing key and increment the version code when distributing updates.

## GitHub APK downloads

- Open [Actions](https://github.com/MengWoods/Kid-Kit/actions/workflows/android.yml) and download the **KidKit-Android** artifact from a successful run. Unzip it to get `KidKit.apk`.
- A pushed `v*` tag also publishes `KidKit.apk` directly under [Releases](https://github.com/MengWoods/Kid-Kit/releases).

For Android to install an update over an existing copy, both builds must use the same signing key. For repeatable CI signing, set the repository secrets `KIDKIT_KEYSTORE_BASE64`, `KIDKIT_KEY_ALIAS`, `KIDKIT_STORE_PASS`, and `KIDKIT_KEY_PASS`. Without these secrets, CI uses a debug key, which can differ between runs. Increment the Android version code in `android/build-apk.sh` for each release.
