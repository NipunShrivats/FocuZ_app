import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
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
  { id: '15m', label: '15 min', minutes: 15 },
  { id: '30m', label: '30 min', minutes: 30 },
  { id: '1h', label: '1 hour', minutes: 60 },
  { id: '2h', label: '2 hours', minutes: 120 },
  { id: 'eod', label: 'Rest of day', minutes: 'end_of_day' },
];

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
  const [selectedPresetId, setSelectedPresetId] = useState<string>('30m');
  const [customHours, setCustomHours] = useState('');
  const [customMinutes, setCustomMinutes] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isNativeBridgeAvailable) {
      setLoading(false);
      return;
    }
    let mounted = true;
    const loadApps = async () => {
      try {
        const list = await AppBlockerBridge.getInstalledApps();
        if (mounted) {
          setApps(list);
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
  }, []);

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
  const sheetBottomPadding = keyboardHeight > 0 ? 16 : Math.max(insets.bottom, 16) + 12;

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
        <FlatList
          data={filteredApps}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}
          renderItem={({ item }) => (
            <Pressable style={styles.appRow} onPress={() => openDurationPicker(item)}>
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
      )}

      <Modal
        visible={selectedApp !== null}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="slide"
        onRequestClose={closeDurationPicker}
      >
        <View style={[styles.modalBackdrop, { paddingBottom: keyboardHeight }]}>
          <Pressable style={styles.backdropDismissArea} onPress={closeDurationPicker} />
          <View style={[styles.modalSheet, { paddingBottom: sheetBottomPadding }]}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalHeaderRow}>
                <FocuZLogo size={28} variant="dark" />
                <Text style={styles.modalTitle} numberOfLines={1}>
                  Block {selectedApp?.name}
                </Text>
              </View>
              <Text style={styles.modalSubtitle}>How long do you want to block this app?</Text>

              <View style={styles.presetGrid}>
                {DURATION_PRESETS.map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <Pressable
                      key={preset.id}
                      style={[styles.presetChip, active && styles.presetChipActive]}
                      onPress={() => handleSelectPreset(preset.id)}
                    >
                      <Text style={[styles.presetText, active && styles.presetTextActive]}>
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.customLabel}>Or enter a custom duration</Text>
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
                  <Text style={styles.customUnit}>hours</Text>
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
                  <Text style={styles.customUnit}>minutes</Text>
                </View>
              </View>

              <View style={styles.strictRow}>
                <View style={styles.strictTextContainer}>
                  <Text style={styles.optionLabel}>Strict Mode</Text>
                  <Text style={styles.optionHint}>Prevent early unlock until timer expires</Text>
                </View>
                <Switch value={strictMode} onValueChange={handleToggleStrict} />
              </View>

              <Text style={styles.summaryText}>
                {computedDurationMs > 0
                  ? `Will stay blocked for ${formatDurationSummary(computedDurationMs)} (until ${formatUnlockClock(previewUnlockAt)})`
                  : 'Select a preset or enter at least 1 minute.'}
              </Text>

              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.secondaryButton, styles.modalButton]}
                  onPress={closeDurationPicker}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.primaryButton,
                    styles.modalButton,
                    computedDurationMs <= 0 && styles.buttonDisabled,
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
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    justifyContent: 'flex-end',
  },
  backdropDismissArea: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    maxHeight: '88%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 14,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  presetChipActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  presetTextActive: {
    color: '#FFFFFF',
  },
  customLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  customRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  customField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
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
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  strictTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  optionHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  summaryText: {
    fontSize: 13,
    color: '#4B5563',
    textAlign: 'center',
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalButton: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#111827',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
});
