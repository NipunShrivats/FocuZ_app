# FocuZ — Project Setup & Installation Guide (For Coding Agents)

This document provides the exact specifications, dependencies, directory structure, and native platform configurations required to bootstrap a lightweight, cross-platform (Android & iOS) **Daily App Blocker** using React Native.

> **Important Constraint:** This app relies on OS-level native APIs (`UsageStatsManager` / Overlay on Android, `FamilyControls` / `DeviceActivity` on iOS). **Do not use Expo Go.** Use **Bare React Native** or **Expo with Prebuild (CNG / Development Builds)**.

---

## 1. Environment Prerequisites

Ensure the development environment meets the following requirements before running setup commands:

* **Node.js:** v20 LTS or newer
* **Package Manager:** `npm` or `yarn`
* **Java (Android):** JDK 17
* **Android:** Android Studio with Android SDK Platform 34+ and Build-Tools
* **iOS (macOS only):** Xcode 15+, CocoaPods (`sudo gem install cocoapods`), and an Apple Developer account (required for `FamilyControls` entitlement on physical devices)

---

## 2. Project Initialization

Initialize a clean TypeScript React Native project (using the Expo blank TypeScript template with prebuild for streamlined native module management, or `@react-native-community/cli`).

### Option A: Expo Prebuild (Recommended for easier iOS Extension config)

```bash
npx create-expo-app@latest FocuZ --template blank-typescript
cd FocuZ
```

### Option B: Bare React Native CLI

```bash
npx @react-native-community/cli@latest init FocuZ
cd FocuZ
```

---

## 3. Lean Dependency Installation

Install only the minimal required packages to keep the final bundle under **15–20 MB**. Avoid heavy UI libraries (e.g., NativeBase, React Native Paper) and large utility libraries (e.g., lodash, moment).

### Core JS & Navigation Dependencies

```bash
npm install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context
```

### Fast Local Storage (JSI / Native-Sharable)

```bash
npm install react-native-mmkv
```

### Lightweight Vector Icons (No bundled icon font packs)

```bash
npm install react-native-svg
```

### iOS Screen Time API Wrapper (Optional if not writing custom Swift bridges from scratch)

```bash
npm install react-native-device-activity
```

### Generate Native Directories (If using Expo Prebuild)

```bash
npx expo prebuild --clean
```

### Install iOS Pods (macOS)

```bash
cd ios && pod install && cd ..
```

---

## 4. Target Directory Structure

Organize the repository so all platform-specific enforcement stays isolated behind a single TypeScript bridge:

```text
FocuZ/
├── src/
│   ├── bridge/
│   │   ├── AppBlockerBridge.ts      # Unified TS interface calling native modules
│   │   └── types.ts                 # Shared LockRule, AppInfo, PermissionStatus types
│   ├── storage/
│   │   └── lockStore.ts             # MMKV wrapper for active locks & settings
│   ├── screens/
│   │   ├── HomeScreen.tsx           # Active locks + countdowns + quick lock button
│   │   ├── AppPickerScreen.tsx      # Android FlatList / iOS FamilyActivityPicker trigger
│   │   └── PermissionsScreen.tsx    # Guided OS permission onboarding
│   ├── components/
│   │   └── LockCard.tsx             # Minimal UI card using RN StyleSheet
│   └── App.tsx                      # Root navigator
├── android/
│   └── app/src/main/java/com/focuz/
│       ├── AppBlockerModule.kt      # Native Module exposing methods to JS
│       ├── AppBlockerPackage.kt     # Registers AppBlockerModule
│       ├── AppMonitorService.kt     # Foreground Service checking foreground app
│       ├── BlockOverlayActivity.kt  # Full-screen lock screen overlay
│       └── BootReceiver.kt          # Restarts monitoring after device reboot
└── ios/
    ├── FocuZ/
    │   └── AppBlockerModule.swift   # Bridges FamilyControls & ManagedSettings
    ├── DeviceActivityMonitor/       # iOS App Extension (runs schedules in background)
    └── ShieldConfiguration/         # iOS App Extension (customizes native lock shield)
```

---

## 5. Native Platform Configuration

### A. Android Configuration

1. **Permissions (`android/app/src/main/AndroidManifest.xml`)** Add the following permissions inside `<manifest>`:

   ```xml
   <uses-permission android:name="android.permission.PACKAGE_USAGE_STATS" tools:ignore="ProtectedPermissions" />
   <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
   <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
   <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
   <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
   <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" tools:ignore="QueryAllPackagesPermission" />
   ```

2. **Bundle Size Optimization (`android/app/build.gradle`)** Enable R8 code shrinking, resource shrinking, and Hermes in the `release` build type:

   ```gradle
   android {
       buildTypes {
           release {
               minifyEnabled true
               shrinkResources true
               proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"
           }
       }
   }
   ```

   *Always build `.aab` (`./gradlew bundleRelease`) for distribution instead of a universal `.apk`.*

---

### B. iOS Configuration

1. **Capabilities (Xcode -> Signing & Capabilities)**

   * Add **Family Controls** capability to the main app target.
   * Add **App Groups** capability (e.g., `group.com.yourcompany.focuz`) to the **Main App**, **DeviceActivityMonitor Extension**, and **ShieldConfiguration Extension** so they can share lock rules and opaque `ApplicationToken` data.

2. **App Extensions (Xcode -> File -> New -> Target)**

   * Create a **Device Activity Monitor Extension** target to enforce `intervalDidStart` and `intervalDidEnd` schedules when the main app is closed.
   * Create a **Shield Configuration Extension** target to customize the lock screen UI shown over blocked apps.

3. **Entitlements Requirement**

   * For App Store / TestFlight distribution, request the **Family Controls (Distribution)** entitlement via the Apple Developer Portal. Local development works with a standard development provisioning profile on a physical iOS 16+ device.

---

## 6. Metro & Performance Configuration

Update `metro.config.js` to enable `inlineRequires`, which defers loading JS modules until needed and reduces startup memory:

```javascript
const { getDefaultConfig } = require('@react-native/metro-config'); // or 'expo/metro-config'

const config = getDefaultConfig(__dirname);

config.transformer = {
  ...config.transformer,
  getTransformOptions: async () => ({
    transform: {
      experimentalImportSupport: false,
      inlineRequires: true,
    },
  }),
};

module.exports = config;
```

---

## 7. Unified Native Bridge Contract (`src/bridge/types.ts`)

The coding agent should implement both Android (Kotlin) and iOS (Swift) native modules to satisfy this exact TypeScript interface:

```typescript
export interface LockRule {
  targetId: string;       // Package name on Android; opaque token key on iOS
  appName: string;
  lockedAt: number;       // Unix timestamp (ms)
  unlockAt: number;       // Unix timestamp (ms) - capped at 23:59:59 for daily locks
  strictMode: boolean;
}

export interface PermissionStatus {
  usageAccessGranted: boolean; // Android UsageStats / iOS FamilyControls auth
  overlayGranted: boolean;     // Android Draw Over Apps (always true on iOS)
}

export interface AppBlockerBridgeSpec {
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  getInstalledApps(): Promise<Array<{ id: string; name: string }>>; // Android only
  openNativeAppPicker(): Promise<string[]>;                         // iOS FamilyActivityPicker
  lockApp(targetId: string, durationMs: number, strictMode: boolean): Promise<void>;
  unlockApp(targetId: string): Promise<void>;
  getActiveLocks(): Promise<LockRule[]>;
}
```

---

## 8. Build & Verification Commands

* **Run on Android Emulator / Device:**

  ```bash
  npx react-native run-android
  # or with Expo Prebuild:
  npx expo run:android
  ```
* **Run on Physical iOS Device (Screen Time APIs require a real device):**

  ```bash
  npx react-native run-ios --device
  # or with Expo Prebuild:
  npx expo run:ios --device
  ```
* **Production Android App Bundle (`.aab`):**

  ```bash
  cd android && ./gradlew bundleRelease
  ```