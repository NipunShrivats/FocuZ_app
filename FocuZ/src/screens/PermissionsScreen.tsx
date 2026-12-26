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
  type PermissionStatus,
} from '../bridge/AppBlockerBridge';
import { FocuZLogo } from '../components/FocuZLogo';

export function PermissionsScreen() {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<PermissionStatus>({
    usageAccessGranted: false,
    overlayGranted: false,
  });

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(14)).current;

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

  const handleRequest = useCallback(async () => {
    if (!isNativeBridgeAvailable) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setStatus((prev) => {
        if (!prev.usageAccessGranted) {
          return { ...prev, usageAccessGranted: true };
        }
        return { ...prev, overlayGranted: true };
      });
      return;
    }
    try {
      const next = await AppBlockerBridge.requestPermissions();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setStatus(next);
    } catch (error) {
      Alert.alert('Permissions unavailable', String(error));
    }
  }, []);

  const allGranted = status.usageAccessGranted && status.overlayGranted;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, 16) + 16,
          opacity: fade,
          transform: [{ translateY: slide }],
        },
      ]}
    >
      <View style={styles.brandHeader}>
        <FocuZLogo size={40} variant="dark" />
        <Text style={styles.heading}>Android Permissions</Text>
      </View>
      <Text style={styles.description}>
        FocuZ needs Usage Access and Display Over Other Apps to detect and lock selected apps.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Usage Access</Text>
        <Text style={[styles.badge, status.usageAccessGranted ? styles.granted : styles.pending]}>
          {status.usageAccessGranted ? 'Granted' : 'Required'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Display Over Other Apps</Text>
        <Text style={[styles.badge, status.overlayGranted ? styles.granted : styles.pending]}>
          {status.overlayGranted ? 'Granted' : 'Required'}
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          allGranted && styles.buttonMuted,
          pressed && !allGranted && styles.buttonPressed,
        ]}
        onPress={() => void handleRequest()}
        disabled={allGranted}
      >
        <Text style={styles.primaryButtonText}>
          {allGranted
            ? 'All Permissions Granted'
            : isNativeBridgeAvailable
              ? 'Grant Next Permission'
              : 'Simulate Grant Permission'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    padding: 16,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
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
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 12,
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
    backgroundColor: '#111827',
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
