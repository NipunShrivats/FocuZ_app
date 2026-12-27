import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type LockRule,
} from '../bridge/AppBlockerBridge';
import { FocusLogo } from '../components/FocusLogo';
import { LockCard } from '../components/LockCard';
import { TypewriterText } from '../components/TypewriterText';
import {
  getStoredLocks,
  getUserName,
  removeStoredLock,
  setStoredLocks,
} from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';
import { triggerUnlockHaptic } from '../utils/haptics';

interface HomeScreenProps {
  onOpenAppPicker: () => void;
  isFocused: boolean;
}

function PlusIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5V19M5 12H19"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function HomeScreen({ onOpenAppPicker, isFocused }: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [locks, setLocks] = useState<LockRule[]>(() => getStoredLocks());
  const [userName, setUserNameState] = useState<string>(() => getUserName());
  const [, setTick] = useState(0);

  const refreshLocks = useCallback(async () => {
    if (!isNativeBridgeAvailable) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setLocks(getStoredLocks().filter((lock) => lock.unlockAt > Date.now()));
      return;
    }
    try {
      const active = await AppBlockerBridge.getActiveLocks();
      setStoredLocks(active);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setLocks(active);
    } catch {
      setLocks(getStoredLocks());
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      setUserNameState(getUserName());
      void refreshLocks();
    }
  }, [isFocused, refreshLocks]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((value) => value + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleUnlock = useCallback(async (targetId: string) => {
    try {
      if (isNativeBridgeAvailable) {
        await AppBlockerBridge.unlockApp(targetId);
      }
      triggerUnlockHaptic();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setLocks(removeStoredLock(targetId));
    } catch (error) {
      Alert.alert('Cannot unlock', String(error));
    }
  }, []);

  const hasLocks = locks.length > 0;
  const bottomBarSpace = Math.max(insets.bottom, 14) + 92;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top + 16,
          paddingBottom: bottomBarSpace,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <FocusLogo size={36} variant={colors.logoVariant} />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Focus</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {hasLocks
                ? `${locks.length} active lock${locks.length === 1 ? '' : 's'} today`
                : 'No apps blocked right now'}
            </Text>
          </View>
        </View>

        {hasLocks ? (
          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.addButtonPressed,
            ]}
            onPress={onOpenAppPicker}
            accessibilityRole="button"
            accessibilityLabel="Add app to lock"
          >
            <PlusIcon color={colors.text} />
          </Pressable>
        ) : null}
      </View>

      {!isNativeBridgeAvailable ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            UI Preview Mode (Expo Go): locks and permissions are simulated in memory. Run a development build for real app blocking.
          </Text>
        </View>
      ) : null}

      {hasLocks ? (
        <FlatList
          data={locks}
          keyExtractor={(item) => item.targetId}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <LockCard rule={item} onUnlock={handleUnlock} />}
        />
      ) : (
        <View style={styles.emptyCenter}>
          <TypewriterText text={userName ? `Welcome ${userName}` : 'Welcome'} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Block distracting apps for today.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.startButton,
              { backgroundColor: colors.primaryBtn },
              pressed && styles.buttonPressed,
            ]}
            onPress={onOpenAppPicker}
          >
            <Text style={[styles.startButtonText, { color: colors.primaryBtnText }]}>
              Start Focus
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  addButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonPressed: {
    transform: [{ scale: 0.93 }],
    backgroundColor: '#F3F4F6',
  },
  notice: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  noticeText: {
    fontSize: 13,
    color: '#92400E',
    lineHeight: 18,
  },
  list: {
    paddingBottom: 16,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 18,
  },
  emptyText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  startButton: {
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  buttonPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
});
