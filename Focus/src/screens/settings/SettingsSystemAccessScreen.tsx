import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../App';
import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type PermissionStatus,
} from '../../bridge/AppBlockerBridge';
import { useTheme } from '../../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'SettingsSystemAccess'>;

export function SettingsSystemAccessScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [permissions, setPermissions] = useState<PermissionStatus>({
    usageAccessGranted: false,
    overlayGranted: false,
  });
  const [deviceAdminEnabled, setDeviceAdminEnabled] = useState(false);

  const refresh = useCallback(async () => {
    const [nextPerms, adminActive] = await Promise.all([
      AppBlockerBridge.checkPermissions(),
      AppBlockerBridge.isDeviceAdminEnabled(),
    ]);
    setPermissions(nextPerms);
    setDeviceAdminEnabled(adminActive);
  }, []);

  useEffect(() => {
    void refresh();
    const unsubFocus = navigation.addListener('focus', () => {
      void refresh();
    });
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh();
      }
    });
    return () => {
      unsubFocus();
      sub.remove();
    };
  }, [navigation, refresh]);

  const handleToggleUninstallProtection = useCallback(async () => {
    if (!isNativeBridgeAvailable) {
      Alert.alert(
        'Requires Android build',
        'Uninstall Protection uses Android Device Admin and requires the Focus APK or dev build.'
      );
      return;
    }

    try {
      if (deviceAdminEnabled) {
        await AppBlockerBridge.disableDeviceAdmin();
        setDeviceAdminEnabled(false);
      } else {
        await AppBlockerBridge.requestDeviceAdmin();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Uninstall Protection', message);
      const adminActive = await AppBlockerBridge.isDeviceAdminEnabled();
      setDeviceAdminEnabled(adminActive);
    }
  }, [deviceAdminEnabled]);

  const allGranted = permissions.usageAccessGranted && permissions.overlayGranted;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={{
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16) + 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Permissions</Text>
      <View
        style={[
          styles.cardGroup,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable
          style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          onPress={() => navigation.navigate('Permissions')}
          accessibilityRole="button"
          accessibilityLabel="Manage Android Permissions"
        >
          <View style={styles.cardInfo}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Android Permissions</Text>
            <Text style={[styles.cardHint, { color: colors.textMuted }]}>
              {isNativeBridgeAvailable
                ? 'Usage Access, Overlay & Notifications'
                : 'Simulated in UI Preview Mode (Expo Go)'}
            </Text>
          </View>
          <View style={styles.trailing}>
            <View
              style={[
                styles.badge,
                { backgroundColor: allGranted ? colors.okBg : colors.pendingBg },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: allGranted ? colors.okText : colors.pendingText },
                ]}
              >
                {allGranted ? 'Ready' : 'Setup'}
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </View>
        </Pressable>
      </View>

      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Protection</Text>
      <View
        style={[
          styles.cardGroup,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable
          style={({ pressed }) => [styles.adminRow, pressed && styles.rowPressed]}
          onPress={() => void handleToggleUninstallProtection()}
          accessibilityRole="switch"
          accessibilityState={{ checked: deviceAdminEnabled }}
          accessibilityLabel="Uninstall Protection"
        >
          <View style={styles.adminTopRow}>
            <View style={styles.cardInfo}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Uninstall Protection</Text>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Device Admin adds an extra step before uninstalling.
              </Text>
            </View>
            <View
              style={[
                styles.toggleTrack,
                {
                  borderColor: deviceAdminEnabled ? colors.accent : colors.inputBorder,
                  backgroundColor: deviceAdminEnabled ? colors.accent : colors.surface,
                },
              ]}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    backgroundColor: deviceAdminEnabled ? '#FFFFFF' : colors.textMuted,
                    alignSelf: deviceAdminEnabled ? 'flex-end' : 'flex-start',
                  },
                ]}
              />
            </View>
          </View>
          <Text style={[styles.adminNote, { color: colors.textMuted }]}>
            Opt-in and removable anytime in Android Device Admin settings. Turning it off here is
            blocked while a strict lock is running.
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
  cardHint: {
    fontSize: 12.5,
    marginTop: 2,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chevron: {
    fontSize: 22,
    lineHeight: 22,
  },
  adminRow: {
    paddingVertical: 14,
  },
  adminTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adminNote: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 8,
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
});
