import { NativeModules, Platform } from 'react-native';

import type {
  AppBlockerBridgeSpec,
  AppInfo,
  LockRule,
  PermissionKey,
  PermissionStatus,
} from './types';

const LINKING_ERROR =
  'The FocuZ native AppBlockerModule is not linked. Run a development build (not Expo Go) after running `npx expo prebuild`.';

const nativeModule = NativeModules.AppBlockerModule as AppBlockerBridgeSpec | undefined;

function requireNativeModule(): AppBlockerBridgeSpec {
  if (!nativeModule) {
    throw new Error(LINKING_ERROR);
  }
  return nativeModule;
}

export const isNativeBridgeAvailable = Boolean(nativeModule);

export const AppBlockerBridge: AppBlockerBridgeSpec = {
  async checkPermissions(): Promise<PermissionStatus> {
    if (!nativeModule) {
      return {
        usageAccessGranted: false,
        overlayGranted: Platform.OS === 'ios',
      };
    }
    return nativeModule.checkPermissions();
  },

  async requestPermissions(): Promise<PermissionStatus> {
    return requireNativeModule().requestPermissions();
  },

  async openPermissionSetting(permission: PermissionKey): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }
    return requireNativeModule().openPermissionSetting(permission);
  },

  async getInstalledApps(): Promise<AppInfo[]> {
    if (Platform.OS !== 'android') {
      return [];
    }
    return requireNativeModule().getInstalledApps();
  },

  async openNativeAppPicker(): Promise<string[]> {
    if (Platform.OS !== 'ios') {
      return [];
    }
    return requireNativeModule().openNativeAppPicker();
  },

  async lockApp(targetId: string, durationMs: number, strictMode: boolean): Promise<void> {
    return requireNativeModule().lockApp(targetId, durationMs, strictMode);
  },

  async unlockApp(targetId: string): Promise<void> {
    return requireNativeModule().unlockApp(targetId);
  },

  async getActiveLocks(): Promise<LockRule[]> {
    if (!nativeModule) {
      return [];
    }
    return nativeModule.getActiveLocks();
  },

  async isDeviceAdminEnabled(): Promise<boolean> {
    if (Platform.OS !== 'android' || !nativeModule) {
      return false;
    }
    return nativeModule.isDeviceAdminEnabled();
  },

  async requestDeviceAdmin(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }
    return requireNativeModule().requestDeviceAdmin();
  },

  async disableDeviceAdmin(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }
    return requireNativeModule().disableDeviceAdmin();
  },
};

export type { AppBlockerBridgeSpec, AppInfo, LockRule, PermissionKey, PermissionStatus };
