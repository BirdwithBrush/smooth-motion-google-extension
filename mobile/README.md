# SmoothMotion for Android

A native Kotlin Android app with a built-in WebView browser. This is a separate Android implementation; the Chrome extension cannot run as a normal extension inside Android Chrome.

## Open and run

1. Install Android Studio (a current stable version).
2. Choose **Open** and select this `mobile/` directory.
3. Let Android Studio sync the Gradle project and install the Android SDK Platform 35 if prompted.
4. Connect an Android phone with USB debugging enabled, or start an emulator.
5. Select the `app` run configuration and press **Run**.

The project uses Kotlin, Android Gradle Plugin 8.7.3, Kotlin 2.0.21, Java 17, and a minimum Android API level of 26.

## Current mobile features

- Built-in browser with address/search field, back, forward, reload and home controls.
- Request blocking using the ad/tracker domain list adapted from the Chrome rules.
- Editable site allowlist: add or remove domains to exempt a site and its subdomains from ad/tracker blocking.
- Redirect warning heuristics for HTTPS-to-HTTP downgrades, IP-address hosts, punycode, suspicious TLDs, known popunder hosts and redirect chains.
- A lightweight ClickFix/fake-verification clipboard-lure detector injected into pages.
- Video visual enhancement toggle and a Performance Boost toggle that disables SmoothMotion's own page enhancements/monitoring.
- Basic page animation-frame and canvas diagnostics.

## Build an installable APK

GitHub Actions builds a debug APK whenever mobile project files are pushed to any branch, or changed in a pull request to `main` after the workflow is available on the default branch. After the workflow completes:

1. Open the repository's **Actions** tab.
2. Select the **Build Android APK** workflow run.
3. Under **Artifacts**, download `SmoothMotion-Android-debug`.
4. Extract the ZIP and install `app-debug.apk` on your Android device. Android may ask you to allow installs from the app used to open the APK.

This is a debug-signed APK for testing, not a Play Store release. It is not signed with a private release key.

## Scope and limitations

Protection applies only to pages loaded inside this app's WebView. It does not filter traffic in Android Chrome or other apps, and it is not a system-wide VPN/ad blocker. The ad list is a starter list adapted from the Chrome project, not a comprehensive filter subscription. Redirect and scam checks are heuristic and can miss threats or produce false positives. The mobile app has not yet been built or tested on a physical Android device; treat this as the first implementation milestone, not a Play Store release.
