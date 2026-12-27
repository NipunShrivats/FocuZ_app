import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Easing,
  FlatList,
  Image,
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

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type AppInfo,
  type LockRule,
} from '../bridge/AppBlockerBridge';
import { FocusLogo } from '../components/FocusLogo';
import {
  capDurationToEndOfDay,
  getStoredLocks,
  upsertStoredLock,
} from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';
import { triggerLockHaptic } from '../utils/haptics';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'AppPicker'>;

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
  const date = new Date(unlockAt);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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

function formatRemainingCountdown(unlockAt: number, now = Date.now()): string {
  const remainingMs = Math.max(0, unlockAt - now);
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function AppPickerScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [activeLocks, setActiveLocks] = useState<LockRule[]>(() =>
    getStoredLocks().filter((lock) => lock.unlockAt > Date.now())
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(Platform.OS === 'android' && isNativeBridgeAvailable);
  const [strictMode, setStrictMode] = useState(false);

  const [selectedApp, setSelectedApp] = useState<AppInfo | null>(null);
  const [renderedApp, setRenderedApp] = useState<AppInfo | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('30m');
  const [customHours, setCustomHours] = useState('');
  const [customMinutes, setCustomMinutes] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(56)).current;
  const sheetScale = useRef(new Animated.Value(0.96)).current;
  const thumbX = useRef(new Animated.Value(strictMode ? 18 : 0)).current;
  const listFade = useRef(new Animated.Value(0)).current;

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
    if (selectedApp) {
      setRenderedApp(selectedApp);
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
    } else if (renderedApp) {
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
          setRenderedApp(null);
        }
      });
    }
  }, [backdropOpacity, renderedApp, selectedApp, sheetScale, sheetTranslateY]);

  useEffect(() => {
    if (!selectedApp) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Keyboard.dismiss();
      setSelectedApp(null);
      return true;
    });
    return () => sub.remove();
  }, [selectedApp]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isNativeBridgeAvailable) {
      setLoading(false);
      listFade.setValue(1);
      return;
    }
    let mounted = true;
    const loadApps = async () => {
      try {
        const list = await AppBlockerBridge.getInstalledApps();
        if (mounted) {
          setApps(list);
          Animated.timing(listFade, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        }
      } catch (error) {
        Alert.alert('Unable to load apps', String(error));
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    void loadApps();
    return () => {
      mounted = false;
    };
  }, [listFade]);

  useEffect(() => {
    const loadLocks = async () => {
      const now = Date.now();
      if (!isNativeBridgeAvailable) {
        setActiveLocks(getStoredLocks().filter((lock) => lock.unlockAt > now));
        return;
      }
      try {
        const list = await AppBlockerBridge.getActiveLocks();
        setActiveLocks(list.filter((lock) => lock.unlockAt > now));
      } catch {
        setActiveLocks(getStoredLocks().filter((lock) => lock.unlockAt > now));
      }
    };
    void loadLocks();
    const unsub = navigation.addListener('focus', () => {
      void loadLocks();
    });
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setActiveLocks((prev) => {
        const next = prev.filter((lock) => lock.unlockAt > current);
        if (next.length !== prev.length) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          return next;
        }
        return prev;
      });
    }, 1000);
    return () => {
      unsub();
      clearInterval(timer);
    };
  }, [navigation]);

  const activeLockMap = useMemo(() => {
    const map = new Map<string, LockRule>();
    for (const rule of activeLocks) {
      if (rule.unlockAt > nowMs) {
        map.set(rule.targetId, rule);
      }
    }
    return map;
  }, [activeLocks, nowMs]);

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return apps;
    }
    return apps.filter(
      (app) => app.name.toLowerCase().includes(query) || app.id.toLowerCase().includes(query)
    );
  }, [apps, searchQuery]);

  const handleToggleStrict = useCallback((value: boolean) => {
    setStrictMode(value);
  }, []);

  const openDurationPicker = useCallback((app: AppInfo) => {
    Keyboard.dismiss();
    setSelectedApp(app);
    setSelectedPresetId('30m');
    setCustomHours('');
    setCustomMinutes('');
    setStrictMode(false);
    thumbX.setValue(0);
  }, [thumbX]);

  const closeDurationPicker = useCallback(() => {
    Keyboard.dismiss();
    setSelectedApp(null);
  }, []);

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

  const confirmLock = useCallback(async () => {
    if (!selectedApp) {
      return;
    }
    Keyboard.dismiss();
    const now = Date.now();
    const durationMs =
      selectedPresetId === 'custom'
        ? capDurationToEndOfDay(
            (Number.parseInt(customHours || '0', 10) * 60 +
              Number.parseInt(customMinutes || '0', 10)) *
              60 *
              1000,
            now
          )
        : (() => {
            const preset = DURATION_PRESETS.find((item) => item.id === selectedPresetId);
            if (!preset) {
              return 0;
            }
            return preset.minutes === 'end_of_day'
              ? getRemainingMsToday(now)
              : capDurationToEndOfDay(preset.minutes * 60 * 1000, now);
          })();

    if (durationMs <= 0) {
      Alert.alert(
        'Invalid duration',
        'Please pick a duration greater than 0 minutes (daily locks are capped at 23:59:59 today).'
      );
      return;
    }

    const existingLock = activeLockMap.get(selectedApp.id);
    const effectiveStrict = existingLock ? existingLock.strictMode || strictMode : strictMode;
    // Extending builds on top of the current remaining lock duration, capped at 23:59:59.
    const totalDurationFromNow = existingLock
      ? capDurationToEndOfDay(Math.max(0, existingLock.unlockAt - now) + durationMs, now)
      : durationMs;

    if (totalDurationFromNow <= 0) {
      Alert.alert(
        'Invalid duration',
        'Daily locks are capped at 23:59:59 today.'
      );
      return;
    }

    try {
      if (isNativeBridgeAvailable) {
        await AppBlockerBridge.lockApp(selectedApp.id, totalDurationFromNow, effectiveStrict);
      }
      upsertStoredLock({
        targetId: selectedApp.id,
        appName: selectedApp.name,
        lockedAt: existingLock ? existingLock.lockedAt : now,
        unlockAt: now + totalDurationFromNow,
        strictMode: effectiveStrict,
      });
      triggerLockHaptic();
      setSelectedApp(null);
      navigation.goBack();
    } catch (error) {
      Alert.alert('Unable to lock app', String(error));
    }
  }, [activeLockMap, customHours, customMinutes, navigation, selectedApp, selectedPresetId, strictMode]);

  const handleOpenIosPicker = useCallback(async () => {
    try {
      const selectedTokens = await AppBlockerBridge.openNativeAppPicker();
      if (selectedTokens.length === 0) {
        return;
      }
      openDurationPicker({ id: selectedTokens[0], name: 'Selected App' });
    } catch (error) {
      Alert.alert('Picker unavailable', String(error));
    }
  }, [openDurationPicker]);

  const renderedExistingLock = renderedApp ? activeLockMap.get(renderedApp.id) : undefined;
  const effectivePreviewDurationMs = renderedExistingLock
    ? capDurationToEndOfDay(
        Math.max(0, renderedExistingLock.unlockAt - Date.now()) + computedDurationMs
      )
    : computedDurationMs;
  const previewUnlockAt = Date.now() + effectivePreviewDurationMs;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {isNativeBridgeAvailable && Platform.OS === 'android' ? (
        <TextInput
          style={[
            styles.searchInput,
            { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          ]}
          placeholder="Search installed apps..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <View style={styles.centerCard}>
          <Text style={styles.emptyTitle}>Choose Apps</Text>
          <Text style={styles.emptyText}>
            iOS uses Apple&apos;s native FamilyActivityPicker to choose apps securely.
          </Text>
          <Pressable style={styles.primaryButton} onPress={() => void handleOpenIosPicker()}>
            <Text style={styles.primaryButtonText}>Open App Picker</Text>
          </Pressable>
        </View>
      ) : !isNativeBridgeAvailable ? (
        <View style={styles.centerCard}>
          <Text style={styles.emptyTitle}>Installed apps require a dev build</Text>
          <Text style={styles.emptyText}>
            Expo Go blocks Android from reading the apps installed on your phone. Run{' '}
            <Text style={styles.mono}>npx expo run:android</Text> once to install the Focus
            development build and see your real app list here.
          </Text>
        </View>
      ) : loading ? (
        <View style={styles.loadingWrap}>
          <FocusLogo size={48} variant={colors.logoVariant} />
          <ActivityIndicator size="small" color={colors.text} style={styles.loadingSpinner} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>Loading installed apps...</Text>
        </View>
      ) : (
        <Animated.View style={[styles.listWrap, { opacity: listFade }]}>
          <FlatList
            data={filteredApps}
            extraData={[nowMs, colors.bg]}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={16}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}
            renderItem={({ item }) => {
              const lockRule = activeLockMap.get(item.id);
              const isLocked = lockRule !== undefined;
              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.appRow,
                    {
                      backgroundColor: isLocked ? colors.lockedBg : colors.surface,
                      borderColor: isLocked ? colors.lockedBorder : colors.border,
                      borderWidth: isLocked ? 1.5 : 1,
                    },
                    pressed && (isLocked ? { backgroundColor: colors.lockedBgPressed } : { opacity: 0.9 }),
                  ]}
                  onPress={() => openDurationPicker(item)}
                >
                  {item.iconUri ? (
                    <Image
                      source={{ uri: item.iconUri }}
                      style={styles.appIcon}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.appIconFallback,
                        { backgroundColor: isLocked ? colors.accent : colors.primaryBtn },
                      ]}
                    >
                      <Text style={[styles.appIconLetter, { color: isLocked ? '#FFFFFF' : colors.primaryBtnText }]}>
                        {item.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.appTextContainer}>
                    <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {isLocked ? (
                      <Text style={[styles.appLockedMeta, { color: colors.lockedMeta }]} numberOfLines={1}>
                        Locked for - {formatRemainingCountdown(lockRule.unlockAt, nowMs)}
                      </Text>
                    ) : (
                      <Text style={[styles.appId, { color: colors.textMuted }]} numberOfLines={1}>
                        {item.id}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={
                      isLocked
                        ? [styles.extendAction, { color: colors.extendText }]
                        : [styles.lockAction, { color: colors.text }]
                    }
                  >
                    {isLocked ? 'Extend' : 'Select'}
                  </Text>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                {searchQuery.trim()
                  ? 'No matching apps found.'
                  : 'No launchable apps returned from Android.'}
              </Text>
            }
          />
        </Animated.View>
      )}

      {renderedApp !== null ? (
        <Animated.View
          style={[
            styles.overlayBackdrop,
            { backgroundColor: colors.backdrop, opacity: backdropOpacity },
            keyboardVisible ? styles.overlayTopAligned : styles.overlayBottomAligned,
          ]}
          pointerEvents={selectedApp ? 'auto' : 'none'}
        >
          <Pressable style={styles.backdropTapArea} onPress={closeDurationPicker} />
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
              <View style={[styles.modalHeaderRow, !keyboardVisible && styles.modalHeaderSpacious]}>
                {renderedApp.iconUri ? (
                  <Image
                    source={{ uri: renderedApp.iconUri }}
                    style={!keyboardVisible ? styles.modalAppIconLarge : styles.modalAppIcon}
                    resizeMode="cover"
                  />
                ) : (
                  <FocusLogo size={!keyboardVisible ? 36 : 24} variant={colors.logoVariant} />
                )}
                <View style={styles.modalHeaderTextWrap}>
                  <Text
                    style={[
                      styles.modalTitle,
                      { color: colors.text },
                      !keyboardVisible && styles.modalTitleLarge,
                    ]}
                    numberOfLines={1}
                  >
                    {renderedExistingLock ? `Extend ${renderedApp.name}` : `Block ${renderedApp.name}`}
                  </Text>
                  {!keyboardVisible ? (
                    <Text style={[styles.modalSubtitleInline, { color: colors.textMuted }]}>
                      {renderedExistingLock
                        ? `Currently locked for - ${formatRemainingCountdown(renderedExistingLock.unlockAt)}`
                        : 'How long do you want to block this app?'}
                    </Text>
                  ) : null}
                </View>
              </View>
              {keyboardVisible ? (
                <Text style={[styles.modalSubtitle, { color: colors.textMuted }]}>
                  {renderedExistingLock
                    ? `Add extra time (currently ${formatRemainingCountdown(renderedExistingLock.unlockAt)} left)`
                    : 'How long do you want to block this app?'}
                </Text>
              ) : null}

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
                onPress={() => handleToggleStrict(!strictMode)}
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
                  ? renderedExistingLock
                    ? `Extended until ${formatUnlockClock(previewUnlockAt)} (${formatDurationSummary(effectivePreviewDurationMs)} total)`
                    : `Blocked for ${formatDurationSummary(computedDurationMs)} (until ${formatUnlockClock(previewUnlockAt)})`
                  : 'Pick a preset or enter at least 1 minute.'}
              </Text>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  styles.modalButton,
                  { backgroundColor: colors.surface, borderColor: colors.inputBorder },
                  pressed && styles.buttonPressed,
                ]}
                onPress={closeDurationPicker}
              >
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  styles.modalButton,
                  { backgroundColor: colors.primaryBtn },
                  computedDurationMs <= 0 && styles.buttonDisabled,
                  pressed && computedDurationMs > 0 && styles.buttonPressed,
                ]}
                onPress={() => void confirmLock()}
                disabled={computedDurationMs <= 0}
              >
                <Text style={[styles.primaryButtonText, { color: colors.primaryBtnText }]}>
                  {computedDurationMs > 0
                    ? renderedExistingLock
                      ? `Extend +${formatDurationSummary(computedDurationMs)}`
                      : `Lock ${formatDurationSummary(computedDurationMs)}`
                    : renderedExistingLock
                      ? 'Extend Lock'
                      : 'Lock App'}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  listWrap: {
    flex: 1,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#111827',
    marginBottom: 12,
  },
  centerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 20,
    marginTop: 12,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  mono: {
    fontWeight: '600',
    color: '#111827',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingSpinner: {
    marginTop: 4,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  appRowLocked: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FF8A00',
    borderWidth: 1.5,
  },
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#F3F4F6',
  },
  appIconFallback: {
    width: 40,
    height: 40,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIconFallbackLocked: {
    backgroundColor: '#FF8A00',
  },
  appIconLetter: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalAppIcon: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#F3F4F6',
  },
  rowPressed: {
    transform: [{ scale: 0.985 }],
    backgroundColor: '#F3F4F6',
  },
  rowLockedPressed: {
    transform: [{ scale: 0.985 }],
    backgroundColor: '#FFEDD5',
  },
  appTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  appName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  appId: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  appLockedMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: '#C2410C',
    marginTop: 2,
  },
  lockAction: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  extendAction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EA580C',
  },
  overlayBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    zIndex: 20,
  },
  overlayBottomAligned: {
    justifyContent: 'flex-end',
  },
  overlayTopAligned: {
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 10,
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
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderSpacious: {
    gap: 12,
    marginBottom: 12,
  },
  modalHeaderTextWrap: {
    flex: 1,
  },
  modalAppIconLarge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  modalTitleLarge: {
    fontSize: 21,
  },
  modalSubtitleInline: {
    fontSize: 13.5,
    color: '#6B7280',
    marginTop: 2,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 10,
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
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 2,
  },
  modalButton: {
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
