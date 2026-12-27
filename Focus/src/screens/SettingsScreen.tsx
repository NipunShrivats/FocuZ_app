import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import {
  AppBlockerBridge,
  type PermissionStatus,
} from '../bridge/AppBlockerBridge';
import { FocusLogo } from '../components/FocusLogo';
import { getUserName, type HapticSettings } from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';
import { loadHapticSettings } from '../utils/haptics';

export type SettingsRouteKey =
  | 'SettingsAppearance'
  | 'SettingsHaptics'
  | 'SettingsProfile'
  | 'SettingsSystemAccess'
  | 'SettingsFocusDefaults'
  | 'SettingsAbout';

interface SettingsScreenProps {
  onOpenSettingsPage: (route: SettingsRouteKey) => void;
  isFocused: boolean;
}

function PaletteIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h4a4 4 0 0 0 0-8h-5Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
      <Circle cx={8} cy={10} r={1.2} fill={color} />
      <Circle cx={11.5} cy={7} r={1.2} fill={color} />
      <Circle cx={7.5} cy={14.5} r={1.2} fill={color} />
    </Svg>
  );
}

function VibrateIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Rect x={8} y={4} width={8} height={16} rx={2} stroke={color} strokeWidth={1.9} />
      <Path
        d="M4.5 9.5L3 12l1.5 2.5M19.5 9.5L21 12l-1.5 2.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function UserIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8.5} r={3.5} stroke={color} strokeWidth={1.9} />
      <Path
        d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function ShieldIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6L12 3Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SlidersIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7h10M18 7h2M4 17h4M12 17h8"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
      <Circle cx={16} cy={7} r={2} stroke={color} strokeWidth={1.9} />
      <Circle cx={10} cy={17} r={2} stroke={color} strokeWidth={1.9} />
    </Svg>
  );
}

function InfoIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={1.9} />
      <Path d="M12 11v5M12 8h.01" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function SettingsScreen({ onOpenSettingsPage, isFocused }: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const { mode, colors } = useTheme();
  const [permissions, setPermissions] = useState<PermissionStatus>({
    usageAccessGranted: false,
    overlayGranted: false,
  });
  const [deviceAdminEnabled, setDeviceAdminEnabled] = useState(false);
  const [savedName, setSavedName] = useState(() => getUserName());
  const [haptics, setHaptics] = useState<HapticSettings>(() => loadHapticSettings());

  const refreshSummary = useCallback(async () => {
    setSavedName(getUserName());
    setHaptics(loadHapticSettings());
    const [nextPerms, adminActive] = await Promise.all([
      AppBlockerBridge.checkPermissions(),
      AppBlockerBridge.isDeviceAdminEnabled(),
    ]);
    setPermissions(nextPerms);
    setDeviceAdminEnabled(adminActive);
  }, []);

  useEffect(() => {
    if (isFocused) {
      void refreshSummary();
    }
  }, [isFocused, refreshSummary]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshSummary();
      }
    });
    return () => sub.remove();
  }, [refreshSummary]);

  const allGranted = permissions.usageAccessGranted && permissions.overlayGranted;

  const bars: Array<{
    route: SettingsRouteKey;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    badge?: { label: string; bg: string; color: string };
  }> = [
    {
      route: 'SettingsAppearance',
      title: 'Appearance',
      subtitle: mode === 'dark' ? 'Dark theme' : 'Light theme',
      icon: <PaletteIcon color={colors.text} />,
    },
    {
      route: 'SettingsHaptics',
      title: 'Haptics',
      subtitle: haptics.enabled
        ? `On · ${haptics.type === 'extraLong' ? 'Extra long' : haptics.type === 'long' ? 'Long' : 'Short'}`
        : 'Off',
      icon: <VibrateIcon color={colors.text} />,
    },
    {
      route: 'SettingsProfile',
      title: 'Profile',
      subtitle: savedName || 'Set nick name',
      icon: <UserIcon color={colors.text} />,
    },
    {
      route: 'SettingsSystemAccess',
      title: 'System Access',
      subtitle: deviceAdminEnabled
        ? 'Permissions & Uninstall Protection on'
        : 'Permissions & Uninstall Protection',
      icon: <ShieldIcon color={colors.text} />,
      badge: {
        label: allGranted ? 'Ready' : 'Setup',
        bg: allGranted ? colors.okBg : colors.pendingBg,
        color: allGranted ? colors.okText : colors.pendingText,
      },
    },
    {
      route: 'SettingsFocusDefaults',
      title: 'Focus Defaults',
      subtitle: 'Strict OFF · Daily cap 23:59:59',
      icon: <SlidersIcon color={colors.text} />,
    },
    {
      route: 'SettingsAbout',
      title: 'About',
      subtitle: 'Focus by Nipun · V1.3',
      icon: <InfoIcon color={colors.text} />,
    },
  ];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.bg, paddingTop: insets.top + 16 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <FocusLogo size={36} variant={colors.logoVariant} />
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Permissions &amp; app preferences
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 14) + 104 }}
      >
        {bars.map((bar) => (
          <Pressable
            key={bar.route}
            style={({ pressed }) => [
              styles.barCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.barPressed,
            ]}
            onPress={() => onOpenSettingsPage(bar.route)}
            accessibilityRole="button"
            accessibilityLabel={bar.title}
          >
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
              {bar.icon}
            </View>
            <View style={styles.barText}>
              <Text style={[styles.barTitle, { color: colors.text }]}>{bar.title}</Text>
              <Text style={[styles.barSubtitle, { color: colors.textMuted }]} numberOfLines={1}>
                {bar.subtitle}
              </Text>
            </View>
            <View style={styles.trailing}>
              {bar.badge ? (
                <View style={[styles.badge, { backgroundColor: bar.badge.bg }]}>
                  <Text style={[styles.badgeText, { color: bar.badge.color }]}>
                    {bar.badge.label}
                  </Text>
                </View>
              ) : null}
              <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  barCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    gap: 12,
  },
  barPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.88,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barText: {
    flex: 1,
  },
  barTitle: {
    fontSize: 15.5,
    fontWeight: '600',
  },
  barSubtitle: {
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
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  chevron: {
    fontSize: 22,
    lineHeight: 22,
  },
});
