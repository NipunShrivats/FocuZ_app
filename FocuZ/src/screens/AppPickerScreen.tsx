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
} from '../bridge/AppBlockerBridge';
import { FocuZLogo } from '../components/FocuZLogo';
import {
  capDurationToEndOfDay,
  getStrictModeDefault,
  setStrictModeDefault,
  upsertStoredLock,
} from '../storage/lockStore';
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

export function AppPickerScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(Platform.OS === 'android' && isNativeBridgeAvailable);
  const [strictMode, setStrictMode] = useState(() => getStrictModeDefault());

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
    setStrictModeDefault(value);
  }, []);

  const openDurationPicker = useCallback((app: AppInfo) => {
    Keyboard.dismiss();
    setSelectedApp(app);
    setSelectedPresetId('30m');
    setCustomHours('');
    setCustomMinutes('');
  }, []);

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
    if (field === 'hours') {
      setCustomHours(digitsOnly);
    } else {
      setCustomMinutes(digitsOnly);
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

    try {
      if (isNativeBridgeAvailable) {
        await AppBlockerBridge.lockApp(selectedApp.id, durationMs, strictMode);
      }
      upsertStoredLock({
        targetId: selectedApp.id,
        appName: selectedApp.name,
        lockedAt: now,
        unlockAt: now + durationMs,
        strictMode,
      });
      setSelectedApp(null);
      navigation.goBack();
    } catch (error) {
      Alert.alert('Unable to lock app', String(error));
    }
  }, [customHours, customMinutes, navigation, selectedApp, selectedPresetId, strictMode]);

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

  const previewUnlockAt = Date.now() + computedDurationMs;

  return (
    <View style={styles.container}>
      {isNativeBridgeAvailable && Platform.OS === 'android' ? (
        <TextInput
          style={styles.searchInput}
          placeholder="Search installed apps..."
          placeholderTextColor="#9CA3AF"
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
            <Text style={styles.mono}>npx expo run:android</Text> once to install the FocuZ
            development build and see your real app list here.
          </Text>
        </View>
      ) : loading ? (
        <View style={styles.loadingWrap}>
          <FocuZLogo size={48} variant="dark" />
          <ActivityIndicator size="small" color="#111827" style={styles.loadingSpinner} />
          <Text style={styles.emptyText}>Loading installed apps...</Text>
        </View>
      ) : (
        <Animated.View style={[styles.listWrap, { opacity: listFade }]}>
          <FlatList
            data={filteredApps}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={16}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.appRow, pressed && styles.rowPressed]}
                onPress={() => openDurationPicker(item)}
              >
                {item.iconUri ? (
                  <Image
                    source={{ uri: item.iconUri }}
                    style={styles.appIcon}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.appIconFallback}>
                    <Text style={styles.appIconLetter}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.appTextContainer}>
                  <Text style={styles.appName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.appId} numberOfLines={1}>
                    {item.id}
                  </Text>
                </View>
                <Text style={styles.lockAction}>Select</Text>
              </Pressable>
            )}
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
            keyboardVisible ? styles.overlayTopAligned : styles.overlayBottomAligned,
            { opacity: backdropOpacity },
          ]}
          pointerEvents={selectedApp ? 'auto' : 'none'}
        >
          <Pressable style={styles.backdropTapArea} onPress={closeDurationPicker} />
          <Animated.View
            style={[
              styles.sheet,
              keyboardVisible
                ? styles.sheetFloatingTop
                : [styles.sheetDockedBottom, { paddingBottom: Math.max(insets.bottom, 14) + 10 }],
              {
                transform: [{ translateY: sheetTranslateY }, { scale: sheetScale }],
              },
            ]}
          >
            <ScrollView
              style={styles.sheetScroll}
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalHeaderRow}>
                {renderedApp.iconUri ? (
                  <Image
                    source={{ uri: renderedApp.iconUri }}
                    style={styles.modalAppIcon}
                    resizeMode="cover"
                  />
                ) : (
                  <FocuZLogo size={24} variant="dark" />
                )}
                <Text style={styles.modalTitle} numberOfLines={1}>
                  Block {renderedApp.name}
                </Text>
              </View>
              <Text style={styles.modalSubtitle}>How long do you want to block this app?</Text>

              <View style={styles.presetGrid}>
                {DURATION_PRESETS.map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <Pressable
                      key={preset.id}
                      style={({ pressed }) => [
                        styles.presetChip,
                        active && styles.presetChipActive,
                        pressed && styles.chipPressed,
                      ]}
                      onPress={() => handleSelectPreset(preset.id)}
                    >
                      <Text style={[styles.presetText, active && styles.presetTextActive]}>
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.customLabel}>Custom duration</Text>
              <View style={styles.customRow}>
                <View style={styles.customField}>
                  <TextInput
                    style={[
                      styles.customInput,
                      selectedPresetId === 'custom' && styles.customInputActive,
                    ]}
                    keyboardType="number-pad"
                    returnKeyType="next"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                    maxLength={2}
                    value={customHours}
                    onChangeText={(value) => handleCustomChange('hours', value)}
                  />
                  <Text style={styles.customUnit}>hr</Text>
                </View>
                <View style={styles.customField}>
                  <TextInput
                    style={[
                      styles.customInput,
                      selectedPresetId === 'custom' && styles.customInputActive,
                    ]}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                    maxLength={3}
                    value={customMinutes}
                    onChangeText={(value) => handleCustomChange('minutes', value)}
                  />
                  <Text style={styles.customUnit}>min</Text>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.strictRow,
                  strictMode && styles.strictRowActive,
                  pressed && styles.chipPressed,
                ]}
                onPress={() => handleToggleStrict(!strictMode)}
                accessibilityRole="switch"
                accessibilityState={{ checked: strictMode }}
                accessibilityLabel="Strict Mode"
              >
                <Text style={styles.strictLabel} numberOfLines={1}>
                  Strict Mode
                  <Text style={styles.strictInlineHint}>
                    {strictMode ? ' · No early unlock' : ' · Lock until timer ends'}
                  </Text>
                </Text>
                <View style={[styles.toggleTrack, strictMode && styles.toggleTrackActive]}>
                  <Animated.View
                    style={[
                      styles.toggleThumb,
                      strictMode && styles.toggleThumbActive,
                      { transform: [{ translateX: thumbX }] },
                    ]}
                  />
                </View>
              </Pressable>

              <Text style={styles.summaryText}>
                {computedDurationMs > 0
                  ? `Blocked for ${formatDurationSummary(computedDurationMs)} (until ${formatUnlockClock(previewUnlockAt)})`
                  : 'Pick a preset or enter at least 1 minute.'}
              </Text>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  styles.modalButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={closeDurationPicker}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  styles.modalButton,
                  computedDurationMs <= 0 && styles.buttonDisabled,
                  pressed && computedDurationMs > 0 && styles.buttonPressed,
                ]}
                onPress={() => void confirmLock()}
                disabled={computedDurationMs <= 0}
              >
                <Text style={styles.primaryButtonText}>
                  {computedDurationMs > 0
                    ? `Lock ${formatDurationSummary(computedDurationMs)}`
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
  lockAction: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
  },
  sheetFloatingTop: {
    borderRadius: 18,
    paddingBottom: 14,
    maxHeight: '94%',
  },
  sheetScroll: {
    flexShrink: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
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
