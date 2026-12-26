import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, StyleSheet, View, useWindowDimensions } from 'react-native';

import {
  AppBlockerBridge,
  isNativeBridgeAvailable,
  type LockRule,
} from '../bridge/AppBlockerBridge';
import { ContactDeveloperOverlay } from '../components/ContactDeveloperOverlay';
import { CurvedBottomBar, TAB_ORDER, type TabKey } from '../components/CurvedBottomBar';
import { GroupDurationSheet } from '../components/GroupDurationSheet';
import {
  capDurationToEndOfDay,
  getFocusGroups,
  getStoredLocks,
  MAX_FOCUS_GROUPS,
  upsertStoredLock,
  type FocusGroup,
} from '../storage/lockStore';
import type { RootStackParamList } from '../App';
import { GroupsScreen } from './GroupsScreen';
import { HomeScreen } from './HomeScreen';
import { MoreScreen } from './MoreScreen';
import { SettingsScreen } from './SettingsScreen';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

export function MainTabsScreen({ navigation }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [contactVisible, setContactVisible] = useState(false);

  const [pendingGroup, setPendingGroup] = useState<FocusGroup | null>(null);
  const [pendingExtending, setPendingExtending] = useState(false);
  const [pendingRemainingMs, setPendingRemainingMs] = useState(0);
  const [groupsRefreshToken, setGroupsRefreshToken] = useState(0);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsubFocus = navigation.addListener('focus', () => setIsScreenFocused(true));
    const unsubBlur = navigation.addListener('blur', () => setIsScreenFocused(false));
    return () => {
      unsubFocus();
      unsubBlur();
    };
  }, [navigation]);

  const handleSelectTab = useCallback(
    (tab: TabKey) => {
      if (tab === activeTab) {
        return;
      }
      setActiveTab(tab);
      const targetIndex = TAB_ORDER.indexOf(tab);
      Animated.spring(progress, {
        toValue: targetIndex,
        friction: 9,
        tension: 72,
        useNativeDriver: true,
      }).start();
    },
    [activeTab, progress]
  );

  const pagerTranslateX = progress.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [0, -screenWidth, -screenWidth * 2, -screenWidth * 3],
  });

  const handleOpenAppPicker = useCallback(() => {
    navigation.navigate('AppPicker');
  }, [navigation]);

  const handleOpenPermissions = useCallback(() => {
    navigation.navigate('Permissions');
  }, [navigation]);

  const handleCreateGroup = useCallback(() => {
    if (getFocusGroups().length >= MAX_FOCUS_GROUPS) {
      Alert.alert(
        'Group limit reached',
        `You can create up to ${MAX_FOCUS_GROUPS} focus groups. Delete an existing group to add another.`
      );
      return;
    }
    navigation.navigate('GroupEditor', {});
  }, [navigation]);

  const handleEditGroup = useCallback(
    (groupId: string) => {
      navigation.navigate('GroupEditor', { groupId });
    },
    [navigation]
  );

  const handleRequestLockGroup = useCallback(
    (group: FocusGroup, isExtending: boolean, remainingMs: number) => {
      setPendingGroup(group);
      setPendingExtending(isExtending);
      setPendingRemainingMs(remainingMs);
    },
    []
  );

  const handleConfirmGroupLock = useCallback(
    async (group: FocusGroup, durationMs: number, strictMode: boolean) => {
      const now = Date.now();
      let appNameMap = new Map<string, string>();
      let existingLocks: LockRule[] = getStoredLocks().filter((lock) => lock.unlockAt > now);

      if (isNativeBridgeAvailable) {
        try {
          const [installed, nativeLocks] = await Promise.all([
            AppBlockerBridge.getInstalledApps(),
            AppBlockerBridge.getActiveLocks(),
          ]);
          appNameMap = new Map(installed.map((app) => [app.id, app.name]));
          existingLocks = nativeLocks.filter((lock) => lock.unlockAt > now);
        } catch {
          // Fall back to cached store names/locks
        }
      }

      const existingMap = new Map(existingLocks.map((lock) => [lock.targetId, lock]));
      let lockedCount = 0;

      try {
        for (const appId of group.appIds) {
          const existing = existingMap.get(appId);
          const effectiveStrict = existing ? existing.strictMode || strictMode : strictMode;
          const totalDurationMs = existing
            ? capDurationToEndOfDay(Math.max(0, existing.unlockAt - now) + durationMs, now)
            : capDurationToEndOfDay(durationMs, now);

          if (totalDurationMs <= 0) {
            continue;
          }

          if (isNativeBridgeAvailable) {
            await AppBlockerBridge.lockApp(appId, totalDurationMs, effectiveStrict);
          }

          upsertStoredLock({
            targetId: appId,
            appName: appNameMap.get(appId) ?? existing?.appName ?? appId,
            lockedAt: existing ? existing.lockedAt : now,
            unlockAt: now + totalDurationMs,
            strictMode: effectiveStrict,
          });
          lockedCount += 1;
        }

        if (lockedCount === 0) {
          Alert.alert('Day ended', 'Daily locks are capped at 23:59:59 today.');
          return;
        }

        setPendingGroup(null);
        setGroupsRefreshToken((token) => token + 1);
      } catch (error) {
        Alert.alert('Unable to lock group', String(error));
      }
    },
    []
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Animated.View
        style={[
          styles.pager,
          {
            width: screenWidth * TAB_ORDER.length,
            transform: [{ translateX: pagerTranslateX }],
          },
        ]}
      >
        <View style={[styles.page, { width: screenWidth }]}>
          <HomeScreen
            onOpenAppPicker={handleOpenAppPicker}
            isFocused={isScreenFocused && activeTab === 'home'}
          />
        </View>
        <View style={[styles.page, { width: screenWidth }]}>
          <GroupsScreen
            isFocused={isScreenFocused && activeTab === 'groups'}
            onCreateGroup={handleCreateGroup}
            onEditGroup={handleEditGroup}
            onRequestLockGroup={handleRequestLockGroup}
            refreshToken={groupsRefreshToken}
          />
        </View>
        <View style={[styles.page, { width: screenWidth }]}>
          <MoreScreen
            onOpenAppPicker={handleOpenAppPicker}
            onOpenPermissions={handleOpenPermissions}
            onOpenGroups={() => handleSelectTab('groups')}
          />
        </View>
        <View style={[styles.page, { width: screenWidth }]}>
          <SettingsScreen
            onOpenPermissions={handleOpenPermissions}
            onOpenContactDeveloper={() => setContactVisible(true)}
            isFocused={isScreenFocused && activeTab === 'settings'}
          />
        </View>
      </Animated.View>

      <CurvedBottomBar
        activeTab={activeTab}
        progress={progress}
        onSelectTab={handleSelectTab}
      />

      <GroupDurationSheet
        group={pendingGroup}
        isExtending={pendingExtending}
        existingRemainingMs={pendingRemainingMs}
        onClose={() => setPendingGroup(null)}
        onConfirm={handleConfirmGroupLock}
      />

      <ContactDeveloperOverlay
        visible={contactVisible}
        onClose={() => setContactVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    overflow: 'hidden',
  },
  pager: {
    flex: 1,
    flexDirection: 'row',
  },
  page: {
    flex: 1,
  },
});
