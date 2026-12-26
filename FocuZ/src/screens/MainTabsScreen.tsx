import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ContactDeveloperOverlay } from '../components/ContactDeveloperOverlay';
import { CurvedBottomBar, TAB_ORDER, type TabKey } from '../components/CurvedBottomBar';
import type { RootStackParamList } from '../App';
import { HomeScreen } from './HomeScreen';
import { MoreScreen } from './MoreScreen';
import { SettingsScreen } from './SettingsScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

export function MainTabsScreen({ navigation }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [contactVisible, setContactVisible] = useState(false);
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
    inputRange: [0, 1, 2],
    outputRange: [0, -screenWidth, -screenWidth * 2],
  });

  const handleOpenAppPicker = useCallback(() => {
    navigation.navigate('AppPicker');
  }, [navigation]);

  const handleOpenPermissions = useCallback(() => {
    navigation.navigate('Permissions');
  }, [navigation]);

  const handleOpenContact = useCallback(() => {
    setContactVisible(true);
  }, []);

  const handleCloseContact = useCallback(() => {
    setContactVisible(false);
  }, []);

  return (
    <View style={styles.root}>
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
          <MoreScreen
            onOpenAppPicker={handleOpenAppPicker}
            onOpenPermissions={handleOpenPermissions}
          />
        </View>
        <View style={[styles.page, { width: screenWidth }]}>
          <SettingsScreen
            onOpenPermissions={handleOpenPermissions}
            onOpenContactDeveloper={handleOpenContact}
            isFocused={isScreenFocused && activeTab === 'settings'}
          />
        </View>
      </Animated.View>

      <CurvedBottomBar
        activeTab={activeTab}
        progress={progress}
        onSelectTab={handleSelectTab}
      />

      <ContactDeveloperOverlay
        visible={contactVisible}
        onClose={handleCloseContact}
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
