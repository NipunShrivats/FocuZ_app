import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import type { LockRule } from '../bridge/types';
import { useTheme } from '../theme/ThemeContext';

interface LockCardProps {
  rule: LockRule;
  onUnlock?: (targetId: string) => void;
}

function formatRemaining(unlockAt: number): string {
  const remainingMs = Math.max(0, unlockAt - Date.now());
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

export function LockCard({ rule, onUnlock }: LockCardProps) {
  const { colors } = useTheme();
  const remaining = formatRemaining(rule.unlockAt);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={styles.info}>
        <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>
          {rule.appName}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {rule.strictMode ? 'Strict lock' : 'Standard lock'} · {remaining} left
        </Text>
      </View>

      {!rule.strictMode && onUnlock ? (
        <Pressable
          style={({ pressed }) => [
            styles.unlockButton,
            { backgroundColor: colors.surfaceAlt },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => onUnlock(rule.targetId)}
          accessibilityRole="button"
          accessibilityLabel={`Unlock ${rule.appName}`}
        >
          <Text style={[styles.unlockText, { color: colors.text }]}>Unlock</Text>
        </Pressable>
      ) : (
        <View style={[styles.strictBadge, { backgroundColor: colors.strictBadgeBg }]}>
          <Text style={[styles.strictText, { color: colors.strictBadgeText }]}>Strict</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 10,
  },
  info: {
    flex: 1,
    marginRight: 12,
  },
  appName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  meta: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  unlockButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  buttonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.85,
  },
  unlockText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  strictBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  strictText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B91C1C',
  },
});
