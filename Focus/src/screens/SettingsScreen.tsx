import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type PermissionStatus,
} from '../bridge/AppBlockerBridge';
import { FocusLogo } from '../components/FocusLogo';
import {
  getUserName,
  isPersistentStorageAvailable,
  setUserName,
} from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';

const GITHUB_REPO_URL = 'https://github.com/NipunShrivats/FocuZ_app';

interface SettingsScreenProps {
  onOpenPermissions: () => void;
  onOpenContactDeveloper: () => void;
  isFocused: boolean;
}

function SunIcon({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={2} />
      <Path
        d="M12 2.5V5M12 19V21.5M4.5 12H2M22 12H19.5M5.6 5.6L7.4 7.4M16.6 16.6L18.4 18.4M18.4 5.6L16.6 7.4M7.4 16.6L5.6 18.4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MoonIcon({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SettingsScreen({
  onOpenPermissions,
  onOpenContactDeveloper,
  isFocused,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const { mode, colors, setMode } = useTheme();
  const [permissions, setPermissions] = useState<PermissionStatus>({
    usageAccessGranted: false,
    overlayGranted: false,
  });
  const [deviceAdminEnabled, setDeviceAdminEnabled] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(() => getUserName());
  const [savedName, setSavedName] = useState(() => getUserName());

  const refreshPermissions = useCallback(async () => {
    const [nextPerms, adminActive] = await Promise.all([
      AppBlockerBridge.checkPermissions(),
      AppBlockerBridge.isDeviceAdminEnabled(),
    ]);
    setPermissions(nextPerms);
    setDeviceAdminEnabled(adminActive);
  }, []);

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

  useEffect(() => {
    if (isFocused) {
      const current = getUserName();
      setSavedName(current);
      setNameDraft(current);
      void refreshPermissions();
    }
  }, [isFocused, refreshPermissions]);

  const handleNameDraftChange = useCallback((value: string) => {
    const sanitized = value.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 8);
    setNameDraft(sanitized);
  }, []);

  const handleSaveName = useCallback(() => {
    const trimmed = nameDraft.trim().slice(0, 8);
    if (!trimmed) {
      return;
    }
    Keyboard.dismiss();
    setUserName(trimmed);
    setSavedName(trimmed);
    setEditingName(false);
  }, [nameDraft]);

  const handleOpenUpdates = useCallback(async () => {
    try {
      await Linking.openURL(GITHUB_REPO_URL);
    } catch {
      Alert.alert('Cannot open GitHub', GITHUB_REPO_URL);
    }
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshPermissions();
      }
    });
    return () => sub.remove();
  }, [refreshPermissions]);

  const allGranted = permissions.usageAccessGranted && permissions.overlayGranted;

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
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Appearance</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Theme</Text>
            <View
              style={[
                styles.themeSegment,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Pressable
                style={[
                  styles.segmentOption,
                  mode === 'light' && { backgroundColor: colors.primaryBtn },
                ]}
                onPress={() => setMode('light')}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === 'light' }}
              >
                <SunIcon color={mode === 'light' ? colors.primaryBtnText : colors.textMuted} />
                <Text
                  style={[
                    styles.segmentText,
                    { color: mode === 'light' ? colors.primaryBtnText : colors.textMuted },
                  ]}
                >
                  Light
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.segmentOption,
                  mode === 'dark' && { backgroundColor: colors.primaryBtn },
                ]}
                onPress={() => setMode('dark')}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === 'dark' }}
              >
                <MoonIcon color={mode === 'dark' ? colors.primaryBtnText : colors.textMuted} />
                <Text
                  style={[
                    styles.segmentText,
                    { color: mode === 'dark' ? colors.primaryBtnText : colors.textMuted },
                  ]}
                >
                  Dark
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Profile</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {editingName ? (
            <View style={styles.editNameWrap}>
              <View style={styles.editNameRow}>
                <TextInput
                  style={[
                    styles.nameInput,
                    { color: colors.text, borderColor: colors.inputBorder },
                  ]}
                  value={nameDraft}
                  onChangeText={handleNameDraftChange}
                  placeholder="Enter nick name"
                  placeholderTextColor={colors.textMuted}
                  autoFocus
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={8}
                  returnKeyType="done"
                  onSubmitEditing={handleSaveName}
                />
                <Pressable
                  style={({ pressed }) => [
                    styles.saveBtn,
                    { backgroundColor: colors.primaryBtn },
                    pressed && styles.cardPressed,
                  ]}
                  onPress={handleSaveName}
                >
                  <Text style={[styles.saveBtnText, { color: colors.primaryBtnText }]}>Save</Text>
                </Pressable>
              </View>
              <Text style={[styles.nameHint, { color: colors.textMuted }]}>
                Max 8 characters · letters and numbers only
              </Text>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
              onPress={() => {
                setNameDraft(savedName.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 8));
                setEditingName(true);
              }}
            >
              <Text style={[styles.rowTitle, { color: colors.text }]}>Nick name</Text>
              <Text style={[styles.rowActionValue, { color: colors.text }]}>
                {savedName || 'Set nick name'} · Edit
              </Text>
            </Pressable>
          )}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>System Access</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={onOpenPermissions}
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
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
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

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Focus Defaults</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Strict Mode default</Text>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>Always OFF</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Daily lock cap</Text>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>23:59:59</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Storage engine</Text>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>
              {isPersistentStorageAvailable ? 'MMKV (JSI)' : 'In-memory'}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>About</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>App</Text>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>Focus by Nipun</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Version</Text>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>V1.2</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <View style={styles.groupRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Package</Text>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>com.nipun.focus</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={() => void handleOpenUpdates()}
            accessibilityRole="link"
            accessibilityLabel="Check for latest APK updates on GitHub"
          >
            <View style={styles.cardInfo}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Check for Updates</Text>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Latest APK &amp; release notes on GitHub
              </Text>
            </View>
            <Text style={[styles.contactArrow, { color: colors.accent }]}>↗</Text>
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={onOpenContactDeveloper}
            accessibilityRole="button"
            accessibilityLabel="Contact Developer"
          >
            <Text style={[styles.rowTitle, { color: colors.text }]}>Contact Developer</Text>
            <Text style={[styles.contactArrow, { color: colors.accent }]}>→</Text>
          </Pressable>
        </View>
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
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  themeSegment: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 7,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.9,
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
    fontSize: 13,
    marginTop: 2,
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
  divider: {
    height: 1,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowActionValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  contactArrow: {
    fontSize: 17,
    fontWeight: '700',
  },
  editNameWrap: {
    paddingVertical: 10,
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nameHint: {
    fontSize: 11.5,
    marginTop: 6,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
  },
  saveBtn: {
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  saveBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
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
