# Flavr mobile app

The Android-first React Native app lives here. It uses Expo development builds because the camera and MapLibre need native modules that Expo Go does not include.

## Run on Android

Install dependencies with Node.js 22.13+, 24.3+, 26+, or 27+:

npm install
npm run android

`npm run android` creates the Android native project from `app.json` when needed, builds a development client, and opens it on a connected Android device or emulator. Android Studio and an installed Android SDK are required.

To start Metro for a development client that is already installed, run `npm start`.

## Build the Android development client with EAS

From `apps/mobile`, run:

```sh
npx eas-cli build --platform android --profile development
```

The development profile produces an APK through Expo's cloud build service. Install the APK from the build page, then run `npm start` to connect the app to Metro.

The MapLibre style URL is set in `app.json` under `expo.extra.mapStyleUrl`. Saved bites, places, and app-owned photo copies are stored locally in SQLite and app-private files.

The Android config plugin generates backup exclusions for cloud backup and device-to-device transfer, with legacy rules for Android 11 and earlier. The generated rules still need verification on an Android device before release. iOS backup exclusion is part of the later iOS release stage.

Physical-device checks in [issue #002](../../docs/references/issues/002-flavr-v1-mobile-release.md) remain part of the Android release gate.

Bite exports use native image capture, photo library, and sharing modules. Rebuild and reinstall the development client after adding these packages before testing **Share bite**.
