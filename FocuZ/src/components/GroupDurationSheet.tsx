import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocuZLogo } from './FocuZLogo';
import { capDurationToEndOfDay, type FocusGroup } from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';

interface GroupDurationSheetProps {
  group: FocusGroup | null;
  isExtending: boolean;
  existingRemainingMs?: number;
  onClose: () => void;
  onConfirm: (group: FocusGroup, durationMs: number, strictMode: boolean) => Promise<void>;
}

type DurationPreset = {
  id: string;
  label: string;
  minutes: number | 'end_of_day';
};

const DURATION_PRESETS: DurationPreset[] = [
  { id: '15m', label: '15m', minutes: 15 },
  { id: '30m', label: '30m', minutes: 30 },
  { id: '1h', label: '1h', minutes: 60 },
  { id: '2h', label: '2h', minutes: 120 },
  { id: 'eod', label: 'All day', minutes: 'end_of_day' },
];

const KEYBOARD_LAYOUT_ANIM = {
  duration: 240,
  create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  update: { type: LayoutAnimation.Types.easeInEaseOut },
  delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
};

function getRemainingMsToday(now = Date.now()): number {
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  return Math.max(0, endOfDay.getTime() - now);
}

function formatUnlockClock(unlockAt: number): string {
  return new Date(unlockAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDurationSummary(durationMs: number): string {
  const totalMinutes = Math.max(1, Math.ceil(durationMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  return `${minutes}m`;
}

export function GroupDurationSheet({
  group,
  isExtending,
  existingRemainingMs = 0,
  onClose,
  onConfirm,
}: GroupDurationSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [renderedGroup, setRenderedGroup] = useState<FocusGroup | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('30m');
  const [customHours, setCustomHours] = useState('');
  const [customMinutes, setCustomMinutes] = useState('');
  const [strictMode, setStrictMode] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(56)).current;
  const sheetScale = useRef(new Animated.Value(0.96)).current;
  const thumbX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(thumbX, {
      toValue: strictMode ? 18 : 0,
      friction: 7,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [strictMode, thumbX]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => {
      LayoutAnimation.configureNext(KEYBOARD_LAYOUT_ANIM);
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      LayoutAnimation.configureNext(KEYBOARD_LAYOUT_ANIM);
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (group) {
      Keyboard.dismiss();
      setRenderedGroup(group);
      setSelectedPresetId('30m');
      setCustomHours('');
      setCustomMinutes('');
      setStrictMode(false);
      setSubmitting(false);
      thumbX.setValue(0);

      backdropOpacity.setValue(0);
      sheetTranslateY.setValue(56);
      sheetScale.setValue(0.96);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetScale, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (renderedGroup) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: 44,
          duration: 190,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetScale, {
          toValue: 0.96,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setRenderedGroup(null);
        }
      });
    }
  }, [backdropOpacity, group, renderedGroup, sheetScale, sheetTranslateY, thumbX]);

  useEffect(() => {
    if (!group) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Keyboard.dismiss();
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [group, onClose]);

  const handleSelectPreset = useCallback((presetId: string) => {
    Keyboard.dismiss();
    setSelectedPresetId(presetId);
    setCustomHours('');
    setCustomMinutes('');
  }, []);

  const handleCustomChange = useCallback((field: 'hours' | 'minutes', value: string) => {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    setSelectedPresetId('custom');
    if (digitsOnly === '') {
      if (field === 'hours') {
        setCustomHours('');
      } else {
        setCustomMinutes('');
      }
      return;
    }
    const parsed = Number.parseInt(digitsOnly, 10);
    if (field === 'hours') {
      if (parsed > 24) {
        return;
      }
      setCustomHours(String(parsed));
    } else {
      if (parsed > 60) {
        return;
      }
      setCustomMinutes(String(parsed));
    }
  }, []);

  const computedDurationMs = useMemo(() => {
    const now = Date.now();
    if (selectedPresetId === 'custom') {
      const hours = Number.parseInt(customHours || '0', 10);
      const minutes = Number.parseInt(customMinutes || '0', 10);
      const rawMs = (hours * 60 + minutes) * 60 * 1000;
      if (rawMs <= 0) {
        return 0;
      }
      return capDurationToEndOfDay(rawMs, now);
    }
    const preset = DURATION_PRESETS.find((item) => item.id === selectedPresetId);
    if (!preset) {
      return 0;
    }
    if (preset.minutes === 'end_of_day') {
      return getRemainingMsToday(now);
    }
    return capDurationToEndOfDay(preset.minutes * 60 * 1000, now);
  }, [customHours, customMinutes, selectedPresetId]);

  const effectiveTotalMs = isExtending
    ? capDurationToEndOfDay(existingRemainingMs + computedDurationMs)
    : computedDurationMs;
  const previewUnlockAt = Date.now() + effectiveTotalMs;

  const handleConfirm = useCallback(async () => {
    if (!group || submitting) {
      return;
    }
    Keyboard.dismiss();
    if (computedDurationMs <= 0) {
      Alert.alert(
        'Invalid duration',
        'Please pick a duration greater than 0 minutes (daily locks are capped at 23:59:59 today).'
      );
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm(group, computedDurationMs, strictMode);
    } finally {
      setSubmitting(false);
    }
  }, [computedDurationMs, group, onConfirm, strictMode, submitting]);

  if (!renderedGroup) {
    return null;
  }

  const countLabel = `${renderedGroup.appIds.length} ${renderedGroup.appIds.length === 1 ? 'app' : 'apps'}`;

  return (
    <Animated.View
      style={[
        styles.overlayBackdrop,
        { backgroundColor: colors.backdrop, opacity: backdropOpacity },
        keyboardVisible
          ? [styles.overlayTopAligned, { paddingTop: insets.top + 12 }]
          : styles.overlayBottomAligned,
      ]}
      pointerEvents={group ? 'auto' : 'none'}
    >
      <Pressable
        style={styles.backdropTapArea}
        onPress={() => {
          Keyboard.dismiss();
          onClose();
        }}
      />
      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface },
          keyboardVisible
            ? styles.sheetFloatingTop
            : [styles.sheetDockedBottom, { paddingBottom: Math.max(insets.bottom, 16) + 14 }],
          {
            transform: [{ translateY: sheetTranslateY }, { scale: sheetScale }],
          },
        ]}
      >
        {!keyboardVisible ? (
          <View style={[styles.sheetHandle, { backgroundColor: colors.handle }]} />
        ) : null}
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={!keyboardVisible ? styles.sheetScrollSpacious : undefined}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.headerRow, !keyboardVisible && styles.headerSpacious]}>
            <FocuZLogo size={!keyboardVisible ? 38 : 24} variant={colors.logoVariant} />
            <View style={styles.headerTextWrap}>
              <Text
                style={[styles.title, { color: colors.text }, !keyboardVisible && styles.titleLarge]}
                numberOfLines={1}
              >
                {isExtending ? `Extend ${renderedGroup.name}` : `Block ${renderedGroup.name}`}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {isExtending
                  ? `Add extra time to all ${countLabel}`
                  : `Lock all ${countLabel} in one tap`}
              </Text>
            </View>
          </View>

          <View style={styles.presetGrid}>
            {DURATION_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  style={({ pressed }) => [
                    styles.presetChip,
                    active
                      ? { backgroundColor: colors.primaryBtn, borderColor: colors.primaryBtn }
                      : { backgroundColor: colors.surface, borderColor: colors.inputBorder },
                    pressed && styles.chipPressed,
                  ]}
                  onPress={() => handleSelectPreset(preset.id)}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: active ? colors.primaryBtnText : colors.text },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.customLabel, { color: colors.textSecondary }]}>
            Custom duration{' '}
            <Text style={[styles.customMaxHint, { color: colors.textMuted }]}>· max 24h / 60m</Text>
          </Text>
          <View style={styles.customRow}>
            <View style={styles.customField}>
              <TextInput
                style={[
                  styles.customInput,
                  {
                    color: colors.text,
                    borderColor: selectedPresetId === 'custom' ? colors.text : colors.inputBorder,
                  },
                ]}
                keyboardType="number-pad"
                returnKeyType="next"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                maxLength={2}
                value={customHours}
                onChangeText={(value) => handleCustomChange('hours', value)}
              />
              <Text style={[styles.customUnit, { color: colors.textMuted }]}>hr</Text>
            </View>
            <View style={styles.customField}>
              <TextInput
                style={[
                  styles.customInput,
                  {
                    color: colors.text,
                    borderColor: selectedPresetId === 'custom' ? colors.text : colors.inputBorder,
                  },
                ]}
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                maxLength={2}
                value={customMinutes}
                onChangeText={(value) => handleCustomChange('minutes', value)}
              />
              <Text style={[styles.customUnit, { color: colors.textMuted }]}>min</Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.strictRow,
              {
                backgroundColor: strictMode ? colors.strictBgActive : colors.strictBg,
                borderColor: strictMode ? colors.strictBorderActive : colors.strictBorder,
              },
              pressed && styles.chipPressed,
            ]}
            onPress={() => setStrictMode((prev) => !prev)}
            accessibilityRole="switch"
            accessibilityState={{ checked: strictMode }}
            accessibilityLabel="Strict Mode"
          >
            <Text style={[styles.strictLabel, { color: colors.strictText }]} numberOfLines={1}>
              Strict Mode
              <Text style={[styles.strictInlineHint, { color: colors.strictHint }]}>
                {strictMode ? ' · No early unlock' : ' · Lock until timer ends'}
              </Text>
            </Text>
            <View
              style={[
                styles.toggleTrack,
                {
                  borderColor: colors.strictBorderActive,
                  backgroundColor: strictMode ? colors.strictBorderActive : colors.surface,
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.toggleThumb,
                  {
                    backgroundColor: strictMode ? '#FFFFFF' : colors.strictBorderActive,
                    transform: [{ translateX: thumbX }],
                  },
                ]}
              />
            </View>
          </Pressable>

          <Text style={[styles.summaryText, { color: colors.textMuted }]}>
            {computedDurationMs > 0
              ? isExtending
                ? `Extended until ${formatUnlockClock(previewUnlockAt)} (${countLabel})`
                : `Blocked for ${formatDurationSummary(computedDurationMs)} (until ${formatUnlockClock(previewUnlockAt)})`
              : 'Pick a preset or enter at least 1 minute.'}
          </Text>
        </ScrollView>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              styles.actionButton,
              { backgroundColor: colors.surface, borderColor: colors.inputBorder },
              pressed && styles.buttonPressed,
            ]}
            onPress={() => {
              Keyboard.dismiss();
              onClose();
            }}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Cancel</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              styles.actionButton,
              { backgroundColor: colors.primaryBtn },
              (computedDurationMs <= 0 || submitting) && styles.buttonDisabled,
              pressed && computedDurationMs > 0 && !submitting && styles.buttonPressed,
            ]}
            onPress={() => void handleConfirm()}
            disabled={computedDurationMs <= 0 || submitting}
          >
            <Text style={[styles.primaryButtonText, { color: colors.primaryBtnText }]}>
              {submitting
                ? 'Applying...'
                : computedDurationMs > 0
                  ? isExtending
                    ? `Extend +${formatDurationSummary(computedDurationMs)}`
                    : `Lock ${renderedGroup.appIds.length} apps`
                  : 'Lock Group'}
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlayBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    zIndex: 60,
  },
  overlayBottomAligned: {
    justifyContent: 'flex-end',
  },
  overlayTopAligned: {
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
  },
  backdropTapArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sheetDockedBottom: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: '52%',
    maxHeight: '85%',
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#D1D5DB',
    marginBottom: 14,
  },
  sheetFloatingTop: {
    borderRadius: 18,
    paddingBottom: 14,
    maxHeight: '94%',
  },
  sheetScroll: {
    flexShrink: 1,
  },
  sheetScrollSpacious: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  headerSpacious: {
    gap: 12,
    marginBottom: 14,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  titleLarge: {
    fontSize: 21,
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  presetGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  presetChipActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  chipPressed: {
    transform: [{ scale: 0.96 }],
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  presetTextActive: {
    color: '#FFFFFF',
  },
  customLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  customMaxHint: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
  },
  customRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  customField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 15,
    color: '#111827',
    textAlign: 'center',
  },
  customInputActive: {
    borderColor: '#111827',
  },
  customUnit: {
    fontSize: 13,
    color: '#6B7280',
  },
  strictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  strictRowActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  strictLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
    marginRight: 8,
  },
  strictInlineHint: {
    fontSize: 11,
    fontWeight: '500',
    color: '#991B1B',
  },
  toggleTrack: {
    width: 40,
    height: 22,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#DC2626',
    backgroundColor: '#FFFFFF',
    padding: 2,
    justifyContent: 'center',
  },
  toggleTrackActive: {
    backgroundColor: '#DC2626',
  },
  toggleThumb: {
    width: 15,
    height: 15,
    borderRadius: 999,
    backgroundColor: '#DC2626',
  },
  toggleThumbActive: {
    backgroundColor: '#FFFFFF',
  },
  summaryText: {
    fontSize: 12,
    color: '#4B5563',
    textAlign: 'center',
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 2,
  },
  actionButton: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
});
