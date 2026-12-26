import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Keyboard,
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
  type PermissionStatus,
} from '../bridge/AppBlockerBridge';
import { FocuZLogo } from '../components/FocuZLogo';
import {
  getUserName,
  isPersistentStorageAvailable,
  setUserName,
} from '../storage/lockStore';

interface SettingsScreenProps {
  onOpenPermissions: () => void;
  onOpenContactDeveloper: () => void;
  isFocused: boolean;
}

export function SettingsScreen({
  onOpenPermissions,
  onOpenContactDeveloper,
  isFocused,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const [permissions, setPermissions] = useState<PermissionStatus>({
    usageAccessGranted: false,
    overlayGranted: false,
  });
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(() => getUserName());
  const [savedName, setSavedName] = useState(() => getUserName());

  const refreshPermissions = useCallback(async () => {
    const next = await AppBlockerBridge.checkPermissions();
    setPermissions(next);
  }, []);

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
        {
          paddingTop: insets.top + 16,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <FocuZLogo size={36} variant="dark" />
          <View>
            <Text style={styles.title}>Settings</Text>
            <Text style={styles.subtitle}>Permissions &amp; app preferences</Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 14) + 104 }}
      >
        <Text style={styles.sectionLabel}>Profile</Text>
        <View style={styles.cardGroup}>
          {editingName ? (
            <View style={styles.editNameWrap}>
              <View style={styles.editNameRow}>
                <TextInput
                  style={styles.nameInput}
                  value={nameDraft}
                  onChangeText={handleNameDraftChange}
                  placeholder="Enter nick name"
                  placeholderTextColor="#9CA3AF"
                  autoFocus
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={8}
                  returnKeyType="done"
                  onSubmitEditing={handleSaveName}
                />
                <Pressable
                  style={({ pressed }) => [styles.saveBtn, pressed && styles.cardPressed]}
                  onPress={handleSaveName}
                >
                  <Text style={styles.saveBtnText}>Save</Text>
                </Pressable>
              </View>
              <Text style={styles.nameHint}>
                Max 8 characters · letters and numbers only
              </Text>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.groupRow, pressed && styles.cardPressed]}
              onPress={() => {
                setNameDraft(savedName.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 8));
                setEditingName(true);
              }}
            >
              <Text style={styles.rowTitle}>Nick name</Text>
              <Text style={styles.rowActionValue}>
                {savedName || 'Set nick name'} · Edit
              </Text>
            </Pressable>
          )}
        </View>

        <Text style={styles.sectionLabel}>System Access</Text>
        <Pressable
          style={({ pressed }) => [styles.cardRow, pressed && styles.cardPressed]}
          onPress={onOpenPermissions}
          accessibilityRole="button"
          accessibilityLabel="Manage Android Permissions"
        >
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle}>Android Permissions</Text>
            <Text style={styles.cardHint}>
              {isNativeBridgeAvailable
                ? 'Usage Access & Display Over Other Apps'
                : 'Simulated in UI Preview Mode (Expo Go)'}
            </Text>
          </View>
          <View style={[styles.badge, allGranted ? styles.badgeOk : styles.badgePending]}>
            <Text style={[styles.badgeText, allGranted ? styles.badgeOkText : styles.badgePendingText]}>
              {allGranted ? 'Ready' : 'Setup'}
            </Text>
          </View>
        </Pressable>

        <Text style={styles.sectionLabel}>Focus Defaults</Text>
        <View style={styles.cardGroup}>
          <View style={styles.groupRow}>
            <Text style={styles.rowTitle}>Strict Mode default</Text>
            <Text style={styles.rowValue}>Always OFF</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.groupRow}>
            <Text style={styles.rowTitle}>Daily lock cap</Text>
            <Text style={styles.rowValue}>23:59:59</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.groupRow}>
            <Text style={styles.rowTitle}>Storage engine</Text>
            <Text style={styles.rowValue}>
              {isPersistentStorageAvailable ? 'MMKV (JSI)' : 'In-memory'}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>About</Text>
        <View style={styles.cardGroup}>
          <View style={styles.groupRow}>
            <Text style={styles.rowTitle}>App</Text>
            <Text style={styles.rowValue}>FocuZ by Nipun</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.groupRow}>
            <Text style={styles.rowTitle}>Version</Text>
            <Text style={styles.rowValue}>V1.2</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.groupRow}>
            <Text style={styles.rowTitle}>Package</Text>
            <Text style={styles.rowValue}>com.focuz</Text>
          </View>
          <View style={styles.divider} />
          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.cardPressed]}
            onPress={onOpenContactDeveloper}
            accessibilityRole="button"
            accessibilityLabel="Contact Developer"
          >
            <Text style={styles.rowTitle}>Contact Developer</Text>
            <Text style={styles.contactArrow}>→</Text>
          </Pressable>
        </View>
      </ScrollView>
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
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 14,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
    backgroundColor: '#F3F4F6',
  },
  cardInfo: {
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  cardHint: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeOk: {
    backgroundColor: '#DCFCE7',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgeOkText: {
    color: '#166534',
  },
  badgePendingText: {
    color: '#92400E',
  },
  cardGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
    backgroundColor: '#F3F4F6',
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#111827',
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  rowActionValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  contactArrow: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FF8A00',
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
    color: '#6B7280',
    marginTop: 6,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#111827',
  },
  saveBtn: {
    backgroundColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
