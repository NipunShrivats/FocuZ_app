import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HapticSettings, HapticType } from '../../storage/lockStore';
import { useTheme } from '../../theme/ThemeContext';
import {
  loadHapticSettings,
  playHapticPattern,
  updateHapticSettings,
} from '../../utils/haptics';

const HAPTIC_TYPE_OPTIONS: Array<{ value: HapticType; label: string; hint: string }> = [
  { value: 'short', label: 'Short', hint: 'Single buzz (500ms)' },
  { value: 'long', label: 'Long', hint: 'Sustained buzz (1000ms)' },
  { value: 'extraLong', label: 'Extra long', hint: 'Double buzz (1000ms × 2)' },
];

export function SettingsHapticsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [haptics, setHaptics] = useState<HapticSettings>(() => loadHapticSettings());

  const handleUpdate = useCallback((patch: Partial<HapticSettings>, preview?: boolean) => {
    const next = updateHapticSettings(patch);
    setHaptics(next);
    if (preview) {
      void playHapticPattern(next.type);
    }
  }, []);

  const renderToggle = (checked: boolean) => (
    <View
      style={[
        styles.toggleTrack,
        {
          borderColor: checked ? colors.accent : colors.inputBorder,
          backgroundColor: checked ? colors.accent : colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.toggleThumb,
          {
            backgroundColor: checked ? '#FFFFFF' : colors.textMuted,
            alignSelf: checked ? 'flex-end' : 'flex-start',
          },
        ]}
      />
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={{
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16) + 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.cardGroup,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable
          style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          onPress={() => handleUpdate({ enabled: !haptics.enabled }, !haptics.enabled)}
          accessibilityRole="switch"
          accessibilityState={{ checked: haptics.enabled }}
          accessibilityLabel="Haptic feedback"
        >
          <View style={styles.cardInfo}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Haptic feedback</Text>
            <Text style={[styles.cardHint, { color: colors.textMuted }]}>
              Vibrate on locks and countdown alerts
            </Text>
          </View>
          {renderToggle(haptics.enabled)}
        </Pressable>
      </View>

      <View
        style={!haptics.enabled && styles.disabledBlock}
        pointerEvents={haptics.enabled ? 'auto' : 'none'}
      >
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Vibration type</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {HAPTIC_TYPE_OPTIONS.map((opt, idx) => {
            const active = haptics.type === opt.value;
            return (
              <React.Fragment key={opt.value}>
                {idx > 0 ? <View style={[styles.divider, { backgroundColor: colors.divider }]} /> : null}
                <Pressable
                  style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
                  onPress={() => handleUpdate({ type: opt.value }, true)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Vibration type ${opt.label}`}
                >
                  <View style={styles.cardInfo}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>{opt.label}</Text>
                    <Text style={[styles.cardHint, { color: colors.textMuted }]}>{opt.hint}</Text>
                  </View>
                  <View
                    style={[
                      styles.radioOuter,
                      { borderColor: active ? colors.accent : colors.inputBorder },
                    ]}
                  >
                    {active ? (
                      <View style={[styles.radioInner, { backgroundColor: colors.accent }]} />
                    ) : null}
                  </View>
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Occasions</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={() => handleUpdate({ onLock: !haptics.onLock }, !haptics.onLock)}
            accessibilityRole="switch"
            accessibilityState={{ checked: haptics.onLock }}
          >
            <View style={styles.cardInfo}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>When locking an app</Text>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Single apps, groups &amp; extensions
              </Text>
            </View>
            {renderToggle(haptics.onLock)}
          </Pressable>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={() =>
              handleUpdate(
                { onTenSecondsLeft: !haptics.onTenSecondsLeft },
                !haptics.onTenSecondsLeft
              )
            }
            accessibilityRole="switch"
            accessibilityState={{ checked: haptics.onTenSecondsLeft }}
          >
            <View style={styles.cardInfo}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>10s before unlock</Text>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Alert when a lock is about to end
              </Text>
            </View>
            {renderToggle(haptics.onTenSecondsLeft)}
          </Pressable>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={() => handleUpdate({ onUnlock: !haptics.onUnlock }, !haptics.onUnlock)}
            accessibilityRole="switch"
            accessibilityState={{ checked: haptics.onUnlock }}
          >
            <View style={styles.cardInfo}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>When unlocking an app</Text>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Confirm manual unlock taps
              </Text>
            </View>
            {renderToggle(haptics.onUnlock)}
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.testButton,
            { backgroundColor: colors.primaryBtn },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => void playHapticPattern(haptics.type)}
          accessibilityRole="button"
          accessibilityLabel="Test vibration"
        >
          <Text style={[styles.testButtonText, { color: colors.primaryBtnText }]}>
            Test vibration
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  cardGroup: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  rowPressed: {
    opacity: 0.7,
  },
  cardInfo: {
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  cardHint: {
    fontSize: 12.5,
    marginTop: 2,
  },
  divider: {
    height: 1,
  },
  disabledBlock: {
    opacity: 0.45,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 17,
    height: 17,
    borderRadius: 999,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 999,
  },
  testButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  testButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
