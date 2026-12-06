# SmoothMotion

SmoothMotion now has two independent projects:

- **[Chrome extension](chrome/README.md)** — the Manifest V3 desktop Chrome extension.
- **[Android app](mobile/README.md)** — a native Kotlin app with its own in-app browser.

## Repository layout

```
chrome/   Existing Chrome extension and its rules/assets
mobile/   Android Studio project
```

## Important Android limitation

The Android app applies its protections only to pages opened inside the SmoothMotion app's built-in browser. It does not install into Android Chrome, intercept traffic from other apps, or provide system-wide ad blocking. The mobile implementation is a separate native app and is not a repackaged Chrome extension.

## Build the Android app

Open the `mobile/` folder in Android Studio, allow Gradle to sync, then run the `app` configuration on an Android device or emulator. See [mobile/README.md](mobile/README.md) for details.
