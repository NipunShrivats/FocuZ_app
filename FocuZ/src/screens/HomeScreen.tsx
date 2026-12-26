import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type LockRule,
} from '../bridge/AppBlockerBridge';
import { FocuZLogo } from '../components/FocuZLogo';
import { LockCard } from '../components/LockCard';
import { getStoredLocks, removeStoredLock, setStoredLocks } from '../storage/lockStore';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [locks, setLocks] = useState<LockRule[]>(() => getStoredLocks());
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
    const unsubscribe = navigation.addListener('focus', () => {
      void refreshLocks();
    });
    return unsubscribe;
  }, [navigation, refreshLocks]);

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
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setLocks(removeStoredLock(targetId));
    } catch (error) {
      Alert.alert('Cannot unlock', String(error));
    }
  }, []);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <FocuZLogo size={36} variant="dark" />
          <View>
            <Text style={styles.title}>FocuZ</Text>
            <Text style={styles.subtitle}>
              {locks.length > 0
                ? `${locks.length} active lock${locks.length === 1 ? '' : 's'} today`
                : 'No apps blocked right now'}
            </Text>
          </View>
        </View>
      </View>

      {!isNativeBridgeAvailable ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            UI Preview Mode (Expo Go): locks and permissions are simulated in memory. Run a development build for real app blocking.
          </Text>
        </View>
      ) : null}

      <FlatList
        data={locks}
        keyExtractor={(item) => item.targetId}
        contentContainerStyle={locks.length === 0 ? styles.emptyContainer : styles.list}
        renderItem={({ item }) => <LockCard rule={item} onUnlock={handleUnlock} />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Tap &ldquo;Quick Lock&rdquo; to pick apps to block for today.</Text>
        }
      />

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
          onPress={() => navigation.navigate('AppPicker')}
        >
          <Text style={styles.primaryButtonText}>Quick Lock</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
          onPress={() => navigation.navigate('Permissions')}
        >
          <Text style={styles.secondaryButtonText}>Permissions</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  header: {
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
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 8,
  },
  primaryButton: {
    flex: 2,
    backgroundColor: '#111827',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
