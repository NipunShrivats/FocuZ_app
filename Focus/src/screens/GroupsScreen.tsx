import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type AppInfo,
  type LockRule,
} from '../bridge/AppBlockerBridge';
import { FocusLogo } from '../components/FocusLogo';
import {
  getFocusGroups,
  getStoredLocks,
  MAX_FOCUS_GROUPS,
  type FocusGroup,
} from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';

interface GroupsScreenProps {
  isFocused: boolean;
  onCreateGroup: () => void;
  onEditGroup: (groupId: string) => void;
  onRequestLockGroup: (group: FocusGroup, isExtending: boolean, remainingMs: number) => void;
  refreshToken: number;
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

function formatRemainingCountdown(unlockAt: number, now = Date.now()): string {
  const remainingMs = Math.max(0, unlockAt - now);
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

export function GroupsScreen({
  isFocused,
  onCreateGroup,
  onEditGroup,
  onRequestLockGroup,
  refreshToken,
}: GroupsScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [groups, setGroups] = useState<FocusGroup[]>(() => getFocusGroups());
  const [activeLocks, setActiveLocks] = useState<LockRule[]>(() =>
    getStoredLocks().filter((lock) => lock.unlockAt > Date.now())
  );
  const [appMap, setAppMap] = useState<Map<string, AppInfo>>(() => new Map());
  const [nowMs, setNowMs] = useState(() => Date.now());

  const refreshData = useCallback(async () => {
    const current = Date.now();
    setGroups(getFocusGroups());
    if (isNativeBridgeAvailable) {
      try {
        const [locks, installed] = await Promise.all([
          AppBlockerBridge.getActiveLocks(),
          AppBlockerBridge.getInstalledApps(),
        ]);
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setActiveLocks(locks.filter((lock) => lock.unlockAt > current));
        const map = new Map<string, AppInfo>();
        for (const app of installed) {
          map.set(app.id, app);
        }
        setAppMap(map);
      } catch {
        setActiveLocks(getStoredLocks().filter((lock) => lock.unlockAt > current));
      }
    } else {
      setActiveLocks(getStoredLocks().filter((lock) => lock.unlockAt > current));
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      void refreshData();
    }
  }, [isFocused, refreshData, refreshToken]);

  useEffect(() => {
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setActiveLocks((prev) => {
        const next = prev.filter((lock) => lock.unlockAt > current);
        if (next.length !== prev.length) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          return next;
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeLockMap = useMemo(() => {
    const map = new Map<string, LockRule>();
    for (const rule of activeLocks) {
      if (rule.unlockAt > nowMs) {
        map.set(rule.targetId, rule);
      }
    }
    return map;
  }, [activeLocks, nowMs]);

  const hasGroups = groups.length > 0;
  const atLimit = groups.length >= MAX_FOCUS_GROUPS;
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
            <Text style={[styles.title, { color: colors.text }]}>Groups</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {hasGroups
                ? `${groups.length}/${MAX_FOCUS_GROUPS} focus ${groups.length === 1 ? 'group' : 'groups'}`
                : `One-tap app bundles · max ${MAX_FOCUS_GROUPS}`}
            </Text>
          </View>
        </View>

        {hasGroups ? (
          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              atLimit && styles.addButtonDisabled,
              pressed && styles.addButtonPressed,
            ]}
            onPress={onCreateGroup}
            accessibilityRole="button"
            accessibilityLabel={
              atLimit ? `Maximum ${MAX_FOCUS_GROUPS} focus groups reached` : 'Create focus group'
            }
            accessibilityState={{ disabled: atLimit }}
          >
            <PlusIcon color={atLimit ? colors.textMuted : colors.text} />
          </Pressable>
        ) : null}
      </View>

      {hasGroups ? (
        <FlatList
          data={groups}
          extraData={nowMs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const lockedRules = item.appIds
              .map((id) => activeLockMap.get(id))
              .filter((r): r is LockRule => r !== undefined);
            const allLocked = item.appIds.length > 0 && lockedRules.length === item.appIds.length;
            const someLocked = lockedRules.length > 0 && !allLocked;
            const earliestUnlockAt =
              lockedRules.length > 0
                ? Math.min(...lockedRules.map((r) => r.unlockAt))
                : 0;
            const remainingMs = earliestUnlockAt > nowMs ? earliestUnlockAt - nowMs : 0;

            const previewIds = item.appIds.slice(0, 4);
            const extraCount = Math.max(0, item.appIds.length - previewIds.length);
            const countText = `${item.appIds.length} ${item.appIds.length === 1 ? 'app' : 'apps'}`;

            return (
              <Pressable
                style={({ pressed }) => [
                  styles.groupCard,
                  {
                    backgroundColor: allLocked ? colors.lockedBg : colors.surface,
                    borderColor: allLocked ? colors.lockedBorder : colors.border,
                    borderWidth: allLocked ? 1.5 : 1,
                  },
                  pressed && (allLocked ? { backgroundColor: colors.lockedBgPressed } : { opacity: 0.9 }),
                ]}
                onPress={() => onEditGroup(item.id)}
              >
                <View style={styles.cardMain}>
                  <View style={styles.cardTextCol}>
                    <Text style={[styles.groupName, { color: colors.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {allLocked ? (
                      <Text style={[styles.lockedMeta, { color: colors.lockedMeta }]}>
                        Locked for - {formatRemainingCountdown(earliestUnlockAt, nowMs)}
                      </Text>
                    ) : someLocked ? (
                      <Text style={[styles.partialMeta, { color: colors.extendText }]}>
                        {lockedRules.length}/{item.appIds.length} apps locked
                      </Text>
                    ) : (
                      <Text style={[styles.countMeta, { color: colors.textMuted }]}>{countText}</Text>
                    )}

                    <View style={styles.iconStrip}>
                      {previewIds.map((appId, idx) => {
                        const info = appMap.get(appId);
                        const label = info?.name ?? appId;
                        return (
                          <View
                            key={appId}
                            style={[
                              styles.iconSlot,
                              { borderColor: allLocked ? colors.lockedBg : colors.surface, backgroundColor: colors.surfaceAlt },
                              idx > 0 && styles.iconOverlap,
                            ]}
                          >
                            {info?.iconUri ? (
                              <Image
                                source={{ uri: info.iconUri }}
                                style={styles.miniIcon}
                                resizeMode="cover"
                              />
                            ) : (
                              <View style={[styles.miniIconFallback, { backgroundColor: colors.primaryBtn }]}>
                                <Text style={[styles.miniIconLetter, { color: colors.primaryBtnText }]}>
                                  {label.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                            )}
                          </View>
                        );
                      })}
                      {extraCount > 0 ? (
                        <View
                          style={[
                            styles.iconSlot,
                            styles.iconOverlap,
                            styles.moreBadge,
                            { borderColor: allLocked ? colors.lockedBg : colors.surface, backgroundColor: colors.surfaceAlt },
                          ]}
                        >
                          <Text style={[styles.moreBadgeText, { color: colors.text }]}>+{extraCount}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <Pressable
                    style={({ pressed }) => [
                      allLocked
                        ? [styles.extendBtn, { backgroundColor: colors.surface, borderColor: colors.lockedBorder }]
                        : [styles.lockBtn, { backgroundColor: colors.primaryBtn }],
                      pressed && styles.btnPressed,
                    ]}
                    onPress={() => onRequestLockGroup(item, allLocked, remainingMs)}
                  >
                    <Text
                      style={
                        allLocked
                          ? [styles.extendBtnText, { color: colors.extendText }]
                          : [styles.lockBtnText, { color: colors.primaryBtnText }]
                      }
                    >
                      {allLocked ? 'Extend' : 'Lock'}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      ) : (
        <View style={styles.emptyCenter}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Focus Groups yet</Text>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Bundle apps like Study or Social and lock them all in one tap.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.createButton,
              { backgroundColor: colors.primaryBtn },
              pressed && styles.btnPressed,
            ]}
            onPress={onCreateGroup}
          >
            <Text style={[styles.createButtonText, { color: colors.primaryBtnText }]}>
              Create Group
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
  addButtonDisabled: {
    opacity: 0.45,
  },
  list: {
    paddingBottom: 16,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    marginBottom: 10,
  },
  groupCardLocked: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FF8A00',
    borderWidth: 1.5,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
    backgroundColor: '#F3F4F6',
  },
  cardLockedPressed: {
    transform: [{ scale: 0.985 }],
    backgroundColor: '#FFEDD5',
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTextCol: {
    flex: 1,
  },
  groupName: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#111827',
  },
  countMeta: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 2,
  },
  partialMeta: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EA580C',
    marginTop: 2,
  },
  lockedMeta: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#C2410C',
    marginTop: 2,
  },
  iconStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  iconSlot: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  iconOverlap: {
    marginLeft: -8,
  },
  miniIcon: {
    width: '100%',
    height: '100%',
  },
  miniIconFallback: {
    flex: 1,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniIconLetter: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  moreBadge: {
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#111827',
  },
  lockBtn: {
    backgroundColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  lockBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  extendBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#FF8A00',
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  extendBtnText: {
    color: '#EA580C',
    fontSize: 13.5,
    fontWeight: '700',
  },
  btnPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  emptyText: {
    fontSize: 14.5,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 21,
  },
  createButton: {
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
