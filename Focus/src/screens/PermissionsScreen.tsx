import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  AppState,
  Easing,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type PermissionKey,
  type PermissionStatus,
} from '../bridge/AppBlockerBridge';
import { FocusLogo } from '../components/FocusLogo';
import { useTheme } from '../theme/ThemeContext';

interface PermissionsScreenProps {
  onContinue?: () => void;
}

export function PermissionsScreen({ onContinue }: PermissionsScreenProps = {}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const isOnboarding = Boolean(onContinue);
  const [status, setStatus] = useState<PermissionStatus>({
    usageAccessGranted: false,
    overlayGranted: false,
  });

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(14)).current;
  const autoAdvancedRef = useRef(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, slide]);

  const refreshStatus = useCallback(async () => {
    const next = await AppBlockerBridge.checkPermissions();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setStatus(next);
  }, []);

  useEffect(() => {
    void refreshStatus();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshStatus();
      }
    });
    return () => sub.remove();
  }, [refreshStatus]);

  const allGranted = status.usageAccessGranted && status.overlayGranted;

  useEffect(() => {
    if (isOnboarding && allGranted && onContinue && !autoAdvancedRef.current) {
      autoAdvancedRef.current = true;
      const timer = setTimeout(onContinue, 550);
      return () => clearTimeout(timer);
    }
  }, [allGranted, isOnboarding, onContinue]);

  const handleOpenPermission = useCallback(async (permission: PermissionKey) => {
    if (!isNativeBridgeAvailable) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setStatus((prev) => {
        if (permission === 'usage') {
          return { ...prev, usageAccessGranted: !prev.usageAccessGranted };
        }
        if (permission === 'overlay') {
          return { ...prev, overlayGranted: !prev.overlayGranted };
        }
        return { ...prev, notificationsGranted: !prev.notificationsGranted };
      });
      return;
    }
    try {
      await AppBlockerBridge.openPermissionSetting(permission);
    } catch (error) {
      Alert.alert('Permissions unavailable', String(error));
    }
  }, []);

  const rows: Array<{
    key: PermissionKey;
    title: string;
    subtitle: string;
    granted: boolean;
    grantedLabel: string;
    pendingLabel: string;
  }> = [
    {
      key: 'usage',
      title: 'Usage Access',
      subtitle: 'Detect when a blocked app opens',
      granted: status.usageAccessGranted,
      grantedLabel: 'Granted',
      pendingLabel: 'Required',
    },
    {
      key: 'overlay',
      title: 'Display Over Other Apps',
      subtitle: 'Show the Focus lock screen',
      granted: status.overlayGranted,
      grantedLabel: 'Granted',
      pendingLabel: 'Required',
    },
    {
      key: 'notifications',
      title: 'Notifications',
      subtitle: 'Show active lock timers in the shade',
      granted: Boolean(status.notificationsGranted),
      grantedLabel: 'Allowed',
      pendingLabel: 'Optional',
    },
  ];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.bg,
          paddingTop: isOnboarding ? insets.top + 32 : 16,
          paddingBottom: Math.max(insets.bottom, 16) + 16,
          opacity: fade,
          transform: [{ translateY: slide }],
        },
      ]}
    >
      <View style={styles.brandHeader}>
        <FocusLogo size={40} variant={colors.logoVariant} />
        <View style={styles.headerTextWrap}>
          <Text style={[styles.heading, { color: colors.text }]}>Android Permissions</Text>
          {isOnboarding ? (
            <Text style={[styles.stepLabel, { color: colors.accent }]}>
              Step 1 of 2 · Required to block apps
            </Text>
          ) : null}
        </View>
      </View>
      <Text style={[styles.description, { color: colors.textMuted }]}>
        Tap any permission below to open its Android settings.
      </Text>

      {rows.map((row) => (
        <Pressable
          key={row.key}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.cardPressed,
          ]}
          onPress={() => void handleOpenPermission(row.key)}
          accessibilityRole="button"
          accessibilityLabel={`${row.title}, ${row.granted ? row.grantedLabel : row.pendingLabel}. Tap to open settings.`}
        >
          <View style={styles.cardTextWrap}>
            <Text style={[styles.label, { color: colors.text }]}>{row.title}</Text>
            <Text style={[styles.cardSubtitle, { color: colors.textMuted }]}>{row.subtitle}</Text>
          </View>
          <View style={styles.cardRight}>
            <Text
              style={[
                styles.badge,
                {
                  backgroundColor: row.granted ? colors.okBg : colors.pendingBg,
                  color: row.granted ? colors.okText : colors.pendingText,
                },
              ]}
            >
              {row.granted ? row.grantedLabel : row.pendingLabel}
            </Text>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </View>
        </Pressable>
      ))}

      {isOnboarding && allGranted && onContinue ? (
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: colors.primaryBtn },
            pressed && styles.buttonPressed,
          ]}
          onPress={onContinue}
        >
          <Text style={[styles.primaryButtonText, { color: colors.primaryBtnText }]}>Continue</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  headerTextWrap: {
    flex: 1,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  stepLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FF8A00',
    marginTop: 2,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.85,
  },
  cardTextWrap: {
    flex: 1,
    marginRight: 12,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  cardSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  chevron: {
    fontSize: 20,
    fontWeight: '400',
    lineHeight: 20,
    marginTop: -1,
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  granted: {
    backgroundColor: '#DCFCE7',
    color: '#166534',
  },
  pending: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  primaryButton: {
    backgroundColor: '#000000',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonMuted: {
    opacity: 0.65,
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
