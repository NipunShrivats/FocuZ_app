# Focus

A lightweight, distraction-free daily app blocker for Android built with React Native (Expo SDK 58 Prebuild) and a native Kotlin enforcement engine.

---

## Preview

<table>
  <tr>
    <td align="center">
      <img src="docs/images/screen-home-empty.jpeg" alt="Focus Home screen with Start Focus button" width="240" /><br />
      <sub><strong>Home (Empty)</strong> · Greeting &amp; Start Focus</sub>
    </td>
    <td align="center">
      <img src="docs/images/screen-home-active.jpeg" alt="Focus Home screen with active Standard and Strict locks" width="240" /><br />
      <sub><strong>Home (Active)</strong> · Standard &amp; Strict locks</sub>
    </td>
  </tr>
</table>

See the full walkthrough and all 18 app screenshots in the [live Release Notes](https://focus-docs-delta.vercel.app/app_release_notes.html) (or browse the [Documentation Portal](https://focus-docs-delta.vercel.app/)).

---

## Latest Version

| Field | Value |
| :--- | :--- |
| **Version** | **V1.3 (`1.3.0`, `versionCode 3`)** |
| **Package ID** | `com.nipun.focus` |
| **Release Date** | December 27, 2026 |
| **Android APK** | [`apk/Focus_V1.3.apk`](apk/Focus_V1.3.apk) (85 MB, `arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`) |
| **Documentation Portal** | [focus-docs-delta.vercel.app](https://focus-docs-delta.vercel.app/) |
| **Release Notes** | [View Live](https://focus-docs-delta.vercel.app/app_release_notes.html) · [`docs/app_release_notes.html`](docs/app_release_notes.html) |
| **Developer Guide** | [View Live](https://focus-docs-delta.vercel.app/developer_guide.html) · [`docs/developer_guide.html`](docs/developer_guide.html) |
| **Platform** | Android 7.0+ (API 24–36/37) |

> **Updating Releases:** Always update the **Latest Version** table above and the **Version History** table below whenever a new APK is added to `apk/`.

---

## Version History

| Version | Date | Highlights | APK | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **V1.3** (`1.3.0`) | Dec 27, 2026 | Added customizable Haptics (`expo-haptics` + native full-strength Android `HapticPlayer.kt`) with 3 types (`Short` 500ms, `Long` 1000ms, `Extra long` 1000ms × 2), per-occasion toggles (locking, 10s before unlock in foreground & background, unlocking), live test button, and a redesigned Settings hub with 6 clean category bars opening dedicated pages | [`apk/Focus_V1.3.apk`](apk/Focus_V1.3.apk) | [V1.3 Notes](https://focus-docs-delta.vercel.app/app_release_notes.html) |
| **V1.2** (`1.2.0`) | Dec 27, 2026 | Rebranded to **Focus** (`com.nipun.focus`) with new padlock logo kit, 4-tab curved floating bottom bar (`Home · Groups · More · Settings`), Focus Groups (max 5, one-tap bundle locking), guided onboarding (`Permissions → Nick name → Home`), tappable permission cards, typewriter greeting, orange locked-app highlights with `Extend`, Dark & Light mode, `InboxStyle` countdown notification bar, opt-in Device Admin Uninstall Protection, Contact Developer overlay | [`apk/Focus_V1.2.apk`](apk/Focus_V1.2.apk) | [Notes](https://focus-docs-delta.vercel.app/app_release_notes.html#release-notes-v12) |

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

1. Download [`apk/Focus_V1.3.apk`](apk/Focus_V1.3.apk) on your phone.
2. Tap the APK → allow **Install unknown apps** if prompted → tap **Install**.
3. Open **Focus** and follow the first-time setup:
   - Grant **Usage Access** and **Display Over Other Apps** (and allow **Notifications** on Android 13+).
   - *(Android 13–15 sideload tip: if Usage Access is grayed out, go to **Settings → Apps → Focus → ⋮ → Allow restricted settings**, then try again.)*
   - Pick your **Nick name** (max 8 letters/numbers).
4. *(OnePlus / Xiaomi / Oppo / Vivo tip)*: Allow **Background activity** for Focus in App Info so monitoring isn't paused by OEM battery management.

---

## Developer Setup

> Do **not** use Expo Go for real app blocking — Focus relies on native Kotlin modules and `react-native-mmkv`.

```bash
cd Focus
npm install
npx tsc --noEmit

# Run dev build on connected device / emulator
npx expo run:android

# Build standalone release APK
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
```

> **Note:** Do not run `npx expo prebuild --clean` unless native edits in `Focus/android/` are migrated into an Expo Config Plugin first.

---

## Author

**Nipun Shrivats**
- [LinkedIn](https://www.linkedin.com/in/nipun-shrivats/)
- [GitHub](https://github.com/NipunShrivats)
- [Instagram](https://www.instagram.com/nipun.y2k/)
