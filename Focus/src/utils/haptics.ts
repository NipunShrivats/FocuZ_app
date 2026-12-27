import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

import {
  AppBlockerBridge,
  isNativeHapticTriggerAvailable,
} from '../bridge/AppBlockerBridge';
import {
  getHapticSettings,
  setHapticSettings,
  type HapticSettings,
  type HapticType,
} from '../storage/lockStore';

export type HapticOccasion = 'lock' | 'tenSecondsLeft' | 'unlock' | 'preview';

export function loadHapticSettings(): HapticSettings {
  return getHapticSettings();
}

export function syncHapticConfigToNative(settings: HapticSettings = getHapticSettings()): void {
  void AppBlockerBridge.setHapticConfig({
    enabled: settings.enabled,
    type: settings.type,
    onTenSecondsLeft: settings.onTenSecondsLeft,
  }).catch(() => {
    // Ignore when native module is unavailable or running an older dev build binary.
  });
}

export function saveHapticSettings(next: HapticSettings): HapticSettings {
  setHapticSettings(next);
  syncHapticConfigToNative(next);
  return next;
}

export function updateHapticSettings(patch: Partial<HapticSettings>): HapticSettings {
  const next: HapticSettings = {
    ...getHapticSettings(),
    ...patch,
  };
  return saveHapticSettings(next);
}

async function performHaptic(type: HapticType): Promise<void> {
  if (Platform.OS === 'android') {
    if (isNativeHapticTriggerAvailable) {
      await AppBlockerBridge.triggerHaptic(type);
      return;
    }
    if (type === 'extraLong') {
      Vibration.vibrate([0, 1000, 250, 1000]);
    } else if (type === 'long') {
      Vibration.vibrate(1000);
    } else {
      Vibration.vibrate(500);
    }
    return;
  }

  // iOS does not expose variable-duration vibrations, so pulse Heavy impact feedback.
  const pulses = type === 'extraLong' ? 8 : type === 'long' ? 4 : 2;
  for (let i = 0; i < pulses; i += 1) {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    if (i < pulses - 1) {
      await new Promise((resolve) => setTimeout(resolve, type === 'extraLong' ? 140 : 120));
    }
  }
}

export async function playHapticPattern(type: HapticType): Promise<void> {
  try {
    await performHaptic(type);
  } catch {
    // Safe no-op on simulators, web, or devices without a vibrator.
  }
}

export async function triggerHaptic(occasion: HapticOccasion): Promise<void> {
  const settings = getHapticSettings();
  if (!settings.enabled && occasion !== 'preview') {
    return;
  }
  if (occasion === 'lock' && !settings.onLock) {
    return;
  }
  if (occasion === 'tenSecondsLeft' && !settings.onTenSecondsLeft) {
    return;
  }
  if (occasion === 'unlock' && !settings.onUnlock) {
    return;
  }
  await playHapticPattern(settings.type);
}

export function triggerLockHaptic(): void {
  void triggerHaptic('lock');
}

export function triggerUnlockHaptic(): void {
  void triggerHaptic('unlock');
}

export function triggerTenSecondsLeftHaptic(): void {
  void triggerHaptic('tenSecondsLeft');
}
