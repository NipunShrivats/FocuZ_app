import { TurboModuleRegistry } from 'react-native';
import type { MMKV } from 'react-native-mmkv';

import type { LockRule } from '../bridge/types';

export interface FocusGroup {
  id: string;
  name: string;
  appIds: string[];
  createdAt: number;
}

export type HapticType = 'short' | 'long' | 'extraLong';

export interface HapticSettings {
  enabled: boolean;
  type: HapticType;
  onLock: boolean;
  onTenSecondsLeft: boolean;
  onUnlock: boolean;
}

export const DEFAULT_HAPTIC_SETTINGS: HapticSettings = {
  enabled: true,
  type: 'short',
  onLock: true,
  onTenSecondsLeft: true,
  onUnlock: true,
};

export const MAX_FOCUS_GROUPS = 5;

const KEYS = {
  ACTIVE_LOCKS: 'focus.activeLocks',
  STRICT_MODE_DEFAULT: 'focus.strictModeDefault',
  USER_NAME: 'focus.userName',
  FOCUS_GROUPS: 'focus.focusGroups',
  THEME_MODE: 'focus.themeMode',
  HAPTIC_SETTINGS: 'focus.hapticSettings',
} as const;

interface MinimalStore {
  getString(key: string): string | undefined;
  set(key: string, value: string | boolean): void;
  getBoolean(key: string): boolean | undefined;
}

function createFallbackStore(): MinimalStore {
  const memory = new Map<string, string | boolean>();
  return {
    getString: (key) => {
      const value = memory.get(key);
      return typeof value === 'string' ? value : undefined;
    },
    set: (key, value) => {
      memory.set(key, value);
    },
    getBoolean: (key) => {
      const value = memory.get(key);
      return typeof value === 'boolean' ? value : undefined;
    },
  };
}

function createStore(): { store: MinimalStore; isPersistent: boolean } {
  try {
    // Check before requiring MMKV so Expo Go never evaluates NitroModules.
    if (TurboModuleRegistry.get('NitroModules') == null) {
      return { store: createFallbackStore(), isPersistent: false };
    }
    const mmkvModule = require('react-native-mmkv') as {
      createMMKV: (config: { id: string }) => MMKV;
    };
    const instance = mmkvModule.createMMKV({ id: 'focus-lock-store' });
    return { store: instance, isPersistent: true };
  } catch {
    return { store: createFallbackStore(), isPersistent: false };
  }
}

const { store, isPersistent } = createStore();

export const storage = store;
export const isPersistentStorageAvailable = isPersistent;

export function getStoredLocks(): LockRule[] {
  const raw = storage.getString(KEYS.ACTIVE_LOCKS);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LockRule[]) : [];
  } catch {
    return [];
  }
}

export function setStoredLocks(locks: LockRule[]): void {
  storage.set(KEYS.ACTIVE_LOCKS, JSON.stringify(locks));
}

export function upsertStoredLock(rule: LockRule): LockRule[] {
  const next = getStoredLocks().filter((item) => item.targetId !== rule.targetId);
  next.push(rule);
  setStoredLocks(next);
  return next;
}

export function removeStoredLock(targetId: string): LockRule[] {
  const next = getStoredLocks().filter((item) => item.targetId !== targetId);
  setStoredLocks(next);
  return next;
}

export function getStrictModeDefault(): boolean {
  return storage.getBoolean(KEYS.STRICT_MODE_DEFAULT) ?? false;
}

export function setStrictModeDefault(enabled: boolean): void {
  storage.set(KEYS.STRICT_MODE_DEFAULT, enabled);
}

export function getUserName(): string {
  return (storage.getString(KEYS.USER_NAME) ?? '').trim();
}

export function setUserName(name: string): void {
  storage.set(KEYS.USER_NAME, name.trim());
}

export function getFocusGroups(): FocusGroup[] {
  const raw = storage.getString(KEYS.FOCUS_GROUPS);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FocusGroup[]) : [];
  } catch {
    return [];
  }
}

export function setFocusGroups(groups: FocusGroup[]): void {
  storage.set(KEYS.FOCUS_GROUPS, JSON.stringify(groups));
}

export function upsertFocusGroup(group: FocusGroup): FocusGroup[] {
  const existing = getFocusGroups();
  const idx = existing.findIndex((item) => item.id === group.id);
  const next = [...existing];
  if (idx >= 0) {
    next[idx] = group;
  } else {
    if (existing.length >= MAX_FOCUS_GROUPS) {
      return existing;
    }
    next.unshift(group);
  }
  setFocusGroups(next);
  return next;
}

export function deleteFocusGroup(groupId: string): FocusGroup[] {
  const next = getFocusGroups().filter((item) => item.id !== groupId);
  setFocusGroups(next);
  return next;
}

export type StoredThemeMode = 'light' | 'dark';

export function getThemeMode(): StoredThemeMode {
  return storage.getString(KEYS.THEME_MODE) === 'dark' ? 'dark' : 'light';
}

export function setThemeMode(mode: StoredThemeMode): void {
  storage.set(KEYS.THEME_MODE, mode);
}

const VALID_HAPTIC_TYPES = new Set<HapticType>(['short', 'long', 'extraLong']);

export function getHapticSettings(): HapticSettings {
  const raw = storage.getString(KEYS.HAPTIC_SETTINGS);
  if (!raw) {
    return { ...DEFAULT_HAPTIC_SETTINGS };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_HAPTIC_SETTINGS };
    }
    const obj = parsed as Partial<HapticSettings>;
    return {
      enabled: typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_HAPTIC_SETTINGS.enabled,
      type: obj.type && VALID_HAPTIC_TYPES.has(obj.type) ? obj.type : DEFAULT_HAPTIC_SETTINGS.type,
      onLock: typeof obj.onLock === 'boolean' ? obj.onLock : DEFAULT_HAPTIC_SETTINGS.onLock,
      onTenSecondsLeft:
        typeof obj.onTenSecondsLeft === 'boolean'
          ? obj.onTenSecondsLeft
          : DEFAULT_HAPTIC_SETTINGS.onTenSecondsLeft,
      onUnlock: typeof obj.onUnlock === 'boolean' ? obj.onUnlock : DEFAULT_HAPTIC_SETTINGS.onUnlock,
    };
  } catch {
    return { ...DEFAULT_HAPTIC_SETTINGS };
  }
}

export function setHapticSettings(settings: HapticSettings): void {
  storage.set(KEYS.HAPTIC_SETTINGS, JSON.stringify(settings));
}

/**
 * Computes milliseconds remaining until 23:59:59.999 local time today,
 * capping daily lock durations to the current day.
 */
export function capDurationToEndOfDay(durationMs: number, now = Date.now()): number {
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  const remainingToday = Math.max(0, endOfDay.getTime() - now);
  return Math.min(durationMs, remainingToday);
}
