export interface AppInfo {
  id: string;        // Package name on Android; opaque token key on iOS
  name: string;
  iconUri?: string;  // Cached local file:// icon URI on Android
}

export interface LockRule {
  targetId: string;       // Package name on Android; opaque token key on iOS
  appName: string;
  lockedAt: number;       // Unix timestamp (ms)
  unlockAt: number;       // Unix timestamp (ms) - capped at 23:59:59 for daily locks
  strictMode: boolean;
}

export interface PermissionStatus {
  usageAccessGranted: boolean;    // Android UsageStats / iOS FamilyControls auth
  overlayGranted: boolean;        // Android Draw Over Apps (always true on iOS)
  notificationsGranted?: boolean; // Android 13+ POST_NOTIFICATIONS (optional)
}

export type PermissionKey = 'usage' | 'overlay' | 'notifications';

export interface NativeHapticConfig {
  enabled: boolean;
  type: 'short' | 'long' | 'extraLong';
  onTenSecondsLeft: boolean;
}

export interface AppBlockerBridgeSpec {
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  openPermissionSetting(permission: PermissionKey): Promise<void>;
  getInstalledApps(): Promise<AppInfo[]>;         // Android only
  openNativeAppPicker(): Promise<string[]>;       // iOS FamilyActivityPicker
  lockApp(targetId: string, durationMs: number, strictMode: boolean): Promise<void>;
  unlockApp(targetId: string): Promise<void>;
  getActiveLocks(): Promise<LockRule[]>;
  isDeviceAdminEnabled(): Promise<boolean>;
  requestDeviceAdmin(): Promise<void>;
  disableDeviceAdmin(): Promise<void>;
  setHapticConfig(config: NativeHapticConfig): Promise<void>;
  triggerHaptic(type: NativeHapticConfig['type']): Promise<void>;
}
