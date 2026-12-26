import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import type { RootStackParamList } from '../App';
import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type AppInfo,
} from '../bridge/AppBlockerBridge';
import { FocuZLogo } from '../components/FocuZLogo';
import {
  deleteFocusGroup,
  getFocusGroups,
  MAX_FOCUS_GROUPS,
  upsertFocusGroup,
} from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupEditor'>;

function CheckIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 13L9.5 17.5L19 7"
        stroke="#FFFFFF"
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function GroupEditorScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const editingId = route.params?.groupId;

  const existingGroup = useMemo(() => {
    if (!editingId) {
      return undefined;
    }
    return getFocusGroups().find((item) => item.id === editingId);
  }, [editingId]);

  const [groupName, setGroupName] = useState(existingGroup?.name ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(existingGroup?.appIds ?? []);
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(Platform.OS === 'android' && isNativeBridgeAvailable);

  useEffect(() => {
    navigation.setOptions({
      title: existingGroup ? 'Edit Group' : 'New Group',
    });
  }, [existingGroup, navigation]);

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

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return apps;
    }
    return apps.filter(
      (app) => app.name.toLowerCase().includes(query) || app.id.toLowerCase().includes(query)
    );
  }, [apps, searchQuery]);

  const handleNameChange = useCallback((value: string) => {
    const sanitized = value.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 16);
    setGroupName(sanitized);
  }, []);

  const toggleApp = useCallback((appId: string) => {
    setSelectedIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  }, []);

  const handleSave = useCallback(() => {
    const trimmed = groupName.trim();
    if (!trimmed || selectedIds.length === 0) {
      return;
    }
    if (!existingGroup && getFocusGroups().length >= MAX_FOCUS_GROUPS) {
      Alert.alert(
        'Group limit reached',
        `You can create up to ${MAX_FOCUS_GROUPS} focus groups. Delete an existing group to add another.`
      );
      return;
    }
    Keyboard.dismiss();
    upsertFocusGroup({
      id: existingGroup?.id ?? `grp_${Date.now()}`,
      name: trimmed,
      appIds: selectedIds,
      createdAt: existingGroup?.createdAt ?? Date.now(),
    });
    navigation.goBack();
  }, [existingGroup, groupName, navigation, selectedIds]);

  const handleDelete = useCallback(() => {
    if (!existingGroup) {
      return;
    }
    Alert.alert(
      `Delete "${existingGroup.name}"?`,
      'This removes the focus group. Active app locks will continue until they expire.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteFocusGroup(existingGroup.id);
            navigation.goBack();
          },
        },
      ]
    );
  }, [existingGroup, navigation]);

  const canSave = groupName.trim().length > 0 && selectedIds.length > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.topForm}>
        <Text style={[styles.label, { color: colors.text }]}>
          Group name <Text style={[styles.hint, { color: colors.textMuted }]}>· max 16 chars</Text>
        </Text>
        <TextInput
          style={[
            styles.nameInput,
            { backgroundColor: colors.surface, borderColor: colors.inputBorder, color: colors.text },
          ]}
          placeholder="e.g. Study, Social, Night"
          placeholderTextColor={colors.textMuted}
          value={groupName}
          onChangeText={handleNameChange}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={16}
        />

        <TextInput
          style={[
            styles.searchInput,
            { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          ]}
          placeholder="Search apps to add..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />

        <View style={styles.selectionMetaRow}>
          <Text style={[styles.selectionMeta, { color: colors.textMuted }]}>
            {selectedIds.length} {selectedIds.length === 1 ? 'app' : 'apps'} selected
          </Text>
          {existingGroup ? (
            <Pressable onPress={handleDelete} hitSlop={8}>
              <Text style={[styles.deleteText, { color: colors.strictText }]}>Delete Group</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {!isNativeBridgeAvailable ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Installed apps require a dev build</Text>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Expo Go cannot list apps on your device. Install the FocuZ APK or dev build to add apps
            to a focus group.
          </Text>
        </View>
      ) : loading ? (
        <View style={styles.loadingWrap}>
          <FocuZLogo size={44} variant={colors.logoVariant} />
          <ActivityIndicator size="small" color={colors.text} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>Loading installed apps...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredApps}
          extraData={selectedIds}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={16}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const checked = selectedSet.has(item.id);
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.appRow,
                  {
                    backgroundColor: checked ? colors.lockedBg : colors.surface,
                    borderColor: checked ? colors.lockedBorder : colors.border,
                    borderWidth: checked ? 1.5 : 1,
                  },
                  pressed && styles.rowPressed,
                ]}
                onPress={() => toggleApp(item.id)}
              >
                {item.iconUri ? (
                  <Image source={{ uri: item.iconUri }} style={styles.appIcon} resizeMode="cover" />
                ) : (
                  <View style={[styles.appIconFallback, { backgroundColor: colors.primaryBtn }]}>
                    <Text style={[styles.appIconLetter, { color: colors.primaryBtnText }]}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.appTextWrap}>
                  <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.appId, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.id}
                  </Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    checked
                      ? styles.checkboxChecked
                      : { backgroundColor: colors.surface, borderColor: colors.inputBorder },
                  ]}
                >
                  {checked ? <CheckIcon /> : null}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {searchQuery.trim() ? 'No matching apps found.' : 'No installed apps returned.'}
            </Text>
          }
        />
      )}

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 14) + 6,
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.cancelBtn,
            { backgroundColor: colors.surface, borderColor: colors.inputBorder },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.cancelText, { color: colors.text }]}>Cancel</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: colors.primaryBtn },
            !canSave && styles.buttonDisabled,
            pressed && canSave && styles.buttonPressed,
          ]}
          onPress={handleSave}
          disabled={!canSave}
        >
          <Text style={[styles.saveText, { color: colors.primaryBtnText }]}>
            Save{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  topForm: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  hint: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#6B7280',
  },
  nameInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15.5,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14.5,
    color: '#111827',
    marginBottom: 10,
  },
  selectionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  selectionMeta: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  deleteText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  appRowSelected: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FF8A00',
    borderWidth: 1.5,
  },
  rowPressed: {
    transform: [{ scale: 0.985 }],
  },
  appIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    marginRight: 12,
    backgroundColor: '#F3F4F6',
  },
  appIconFallback: {
    width: 38,
    height: 38,
    borderRadius: 9,
    marginRight: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIconLetter: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  appTextWrap: {
    flex: 1,
    marginRight: 10,
  },
  appName: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
  },
  appId: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#FF8A00',
    borderColor: '#FF8A00',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 20,
    margin: 16,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  emptyText: {
    fontSize: 13.5,
    color: '#6B7280',
    lineHeight: 19,
    textAlign: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
  },
  saveBtn: {
    flex: 1.5,
    borderRadius: 12,
    backgroundColor: '#000000',
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
});
