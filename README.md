# FocuZ

A lightweight, distraction-free daily app blocker for Android built with React Native (Expo SDK 58 Prebuild) and a native Kotlin enforcement engine.

---

## Latest Version

| Field | Value |
| :--- | :--- |
| **Version** | **V1.2 (`1.2.0`, `versionCode 2`)** |
| **Release Date** | December 26, 2026 |
| **Android APK** | [`apk/FocuZ_V1.2.apk`](apk/FocuZ_V1.2.apk) (41 MB, `arm64-v8a` + `armeabi-v7a`) |
| **Release Notes** | [`docs/focuz_release_notes_V1.2.html`](docs/focuz_release_notes_V1.2.html) |
| **Platform** | Android 7.0+ (API 24–36/37) |

> **Updating Releases:** Always update the **Latest Version** table above and the **Version History** table below whenever a new APK is added to `apk/`.

---

## Version History

| Version | Date | Highlights | APK | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **V1.2** (`1.2.0`) | Dec 26, 2026 | 4-tab curved floating bottom bar (`Home · Groups · More · Settings`), Focus Groups (one-tap bundle locking), guided onboarding (`Permissions → Nick name → Home`), typewriter greeting, orange locked-app highlights with `Extend`, Dark & Light mode, `InboxStyle` countdown notification bar, Contact Developer overlay | [`apk/FocuZ_V1.2.apk`](apk/FocuZ_V1.2.apk) | [`V1.2 Notes`](docs/focuz_release_notes_V1.2.html) |
| **V1.1** (`1.0.0`) | Dec 26, 2026 | Real installed app icons, `WindowManager` `TYPE_APPLICATION_OVERLAY` shield (Android 15 / ColorOS 15), top-floating duration sheet above numpad, compact red Strict Mode toggle, hidden transient nav bar, official FocuZ branding | — | [`V1.1 Notes`](docs/focuz_release_notes_V1.1.html) |

---

## Key Features

- **Real App Discovery & Icons:** Lists all launchable installed apps with instant search and cached `96×96` PNG icons.
- **Focus Groups:** Bundle apps (e.g., *Study* → Instagram, Facebook, Snapchat) and lock or extend them all in one tap.
- **Flexible Daily Locks:** Quick presets (`15m`, `30m`, `1h`, `2h`, `All day`) or custom `hr` / `min` (`max 24h / 60m`), capped at `23:59:59` local time.
- **Strict Mode:** Always OFF by default; when enabled, blocks early unlock in both UI and Kotlin until the timer expires.
- **OS-Level Shield & Persistent Notification:** Full-screen `WindowManager` `TYPE_APPLICATION_OVERLAY` lock screen + expandable `InboxStyle` ongoing notification with live countdown to next unlock.
- **Dark & Light Mode:** Persistent monochrome theme switcher under **Settings → Appearance → Theme**.
- **Reboot Safe:** Locks persist in native `SharedPreferences` and `BootReceiver` resumes monitoring automatically after reboot.

---

## How to Install on Android

1. Download [`apk/FocuZ_V1.2.apk`](apk/FocuZ_V1.2.apk) on your phone.
2. Tap the APK → allow **Install unknown apps** if prompted → tap **Install**.
3. Open **FocuZ** and follow the first-time setup:
   - Grant **Usage Access** and **Display Over Other Apps** (and allow **Notifications** on Android 13+).
   - *(Android 13–15 sideload tip: if Usage Access is grayed out, go to **Settings → Apps → FocuZ → ⋮ → Allow restricted settings**, then try again.)*
   - Pick your **Nick name** (max 8 letters/numbers).
4. *(OnePlus / Xiaomi / Oppo / Vivo tip)*: Allow **Background activity** for FocuZ in App Info so monitoring isn't paused by OEM battery management.

---

## Developer Setup

> Do **not** use Expo Go for real app blocking — FocuZ relies on native Kotlin modules and `react-native-mmkv`.

```bash
cd FocuZ
npm install
npx tsc --noEmit

# Run dev build on connected device / emulator
npx expo run:android

# Build standalone release APK
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
```

> **Note:** Do not run `npx expo prebuild --clean` unless native edits in `FocuZ/android/` are migrated into an Expo Config Plugin first.

---

## Author

**Nipun Shrivats**
- [LinkedIn](https://www.linkedin.com/in/nipun-shrivats/)
- [GitHub](https://github.com/NipunShrivats)
- [Instagram](https://www.instagram.com/nipun.y2k/)
