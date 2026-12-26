import React from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '../theme/ThemeContext';

export type TabKey = 'home' | 'groups' | 'more' | 'settings';

export const TAB_ORDER: TabKey[] = ['home', 'groups', 'more', 'settings'];

interface CurvedBottomBarProps {
  activeTab: TabKey;
  progress: Animated.Value; // 0 = Home, 1 = Groups, 2 = More, 3 = Settings
  onSelectTab: (tab: TabKey) => void;
}

const BAR_HEIGHT = 60;
const BUBBLE_SIZE = 44;
const NOTCH_WIDTH = 74;
const NOTCH_DEPTH = 30;
const SIDE_MARGIN = 18;
const ACTIVE_COLOR = '#FF8A00';
const INACTIVE_COLOR = '#FFFFFF';

function HomeIcon({ color, size = 21 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 10.5L12 3.5L20.5 10.5V19.5C20.5 20.05 20.05 20.5 19.5 20.5H15V14.5C15 13.95 14.55 13.5 14 13.5H10C9.45 13.5 9 13.95 9 14.5V20.5H4.5C3.95 20.5 3.5 20.05 3.5 19.5V10.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function GroupsIcon({ color, size = 21 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4L3.5 8.5L12 13L20.5 8.5L12 4Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path
        d="M4 13L12 17.2L20 13"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path
        d="M4 16.8L12 21L20 16.8"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MoreIcon({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={4} width={6.5} height={6.5} rx={2} stroke={color} strokeWidth={1.9} />
      <Rect x={13.5} y={4} width={6.5} height={6.5} rx={2} stroke={color} strokeWidth={1.9} />
      <Rect x={4} y={13.5} width={6.5} height={6.5} rx={2} stroke={color} strokeWidth={1.9} />
      <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={2} stroke={color} strokeWidth={1.9} />
    </Svg>
  );
}

function SettingsIcon({ color, size = 21 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 15.25C13.7949 15.25 15.25 13.7949 15.25 12C15.25 10.2051 13.7949 8.75 12 8.75C10.2051 8.75 8.75 10.2051 8.75 12C8.75 13.7949 10.2051 15.25 12 15.25Z"
        stroke={color}
        strokeWidth={1.9}
      />
      <Path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 .99-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51.99H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Floating 4-tab curved-notch bottom navigation bar driven natively by a single
 * Animated.Value (0 = Home, 1 = Groups, 2 = More, 3 = Settings).
 */
export function CurvedBottomBar({
  activeTab,
  progress,
  onSelectTab,
}: CurvedBottomBarProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { colors } = useTheme();

  const barWidth = Math.max(280, screenWidth - SIDE_MARGIN * 2);
  const tabCount = TAB_ORDER.length;
  const tabWidth = barWidth / tabCount;

  const wingWidth = barWidth;
  const svgWidth = wingWidth * 2 + NOTCH_WIDTH;
  const notchStart = wingWidth;
  const notchCenter = wingWidth + NOTCH_WIDTH / 2;
  const notchEnd = wingWidth + NOTCH_WIDTH;

  const barPath = [
    `M 0 0`,
    `L ${notchStart - 8} 0`,
    `C ${notchStart + 6} 0, ${notchStart + 12} ${NOTCH_DEPTH}, ${notchCenter} ${NOTCH_DEPTH}`,
    `C ${notchEnd - 12} ${NOTCH_DEPTH}, ${notchEnd - 6} 0, ${notchEnd + 8} 0`,
    `L ${svgWidth} 0`,
    `L ${svgWidth} ${BAR_HEIGHT}`,
    `L 0 ${BAR_HEIGHT}`,
    `Z`,
  ].join(' ');

  const centers = TAB_ORDER.map((_, index) => tabWidth * (index + 0.5));

  const bgTranslateX = progress.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: centers.map((cx) => cx - notchCenter),
  });

  const bubbleTranslateX = progress.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: centers.map((cx) => cx - BUBBLE_SIZE / 2),
  });

  const bubbleScale = progress.interpolate({
    inputRange: [0, 0.5, 1, 1.5, 2, 2.5, 3],
    outputRange: [1, 0.88, 1, 0.88, 1, 0.88, 1],
  });

  const activeOpacity = (idx: number) =>
    progress.interpolate({
      inputRange: TAB_ORDER.map((_, i) => i),
      outputRange: TAB_ORDER.map((_, i) => (i === idx ? 1 : 0)),
    });

  const inactiveOpacity = (idx: number) =>
    progress.interpolate({
      inputRange: TAB_ORDER.map((_, i) => i),
      outputRange: TAB_ORDER.map((_, i) => (i === idx ? 0 : 1)),
    });

  const bottomOffset = Math.max(insets.bottom, 14);

  return (
    <View style={[styles.outer, { bottom: bottomOffset }]} pointerEvents="box-none">
      <View style={[styles.barContainer, { width: barWidth }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bubble,
            {
              backgroundColor: colors.navBarBg,
              transform: [{ translateX: bubbleTranslateX }, { scale: bubbleScale }],
            },
          ]}
        >
          <Animated.View style={[styles.bubbleIcon, { opacity: activeOpacity(0) }]}>
            <HomeIcon color={ACTIVE_COLOR} size={22} />
          </Animated.View>
          <Animated.View style={[styles.bubbleIcon, { opacity: activeOpacity(1) }]}>
            <GroupsIcon color={ACTIVE_COLOR} size={22} />
          </Animated.View>
          <Animated.View style={[styles.bubbleIcon, { opacity: activeOpacity(2) }]}>
            <MoreIcon color={ACTIVE_COLOR} size={20} />
          </Animated.View>
          <Animated.View style={[styles.bubbleIcon, { opacity: activeOpacity(3) }]}>
            <SettingsIcon color={ACTIVE_COLOR} size={22} />
          </Animated.View>
        </Animated.View>

        <View style={styles.pillClip}>
          <Animated.View
            style={[
              styles.svgWrap,
              { width: svgWidth, transform: [{ translateX: bgTranslateX }] },
            ]}
          >
            <Svg width={svgWidth} height={BAR_HEIGHT}>
              <Path d={barPath} fill={colors.navBarBg} />
            </Svg>
          </Animated.View>
        </View>

        <View style={styles.touchRow}>
          <Pressable
            style={styles.tabButton}
            onPress={() => onSelectTab('home')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'home' }}
            accessibilityLabel="Home"
          >
            <Animated.View style={{ opacity: inactiveOpacity(0) }}>
              <HomeIcon color={colors.navBarInactive} />
            </Animated.View>
          </Pressable>

          <Pressable
            style={styles.tabButton}
            onPress={() => onSelectTab('groups')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'groups' }}
            accessibilityLabel="Focus Groups"
          >
            <Animated.View style={{ opacity: inactiveOpacity(1) }}>
              <GroupsIcon color={colors.navBarInactive} />
            </Animated.View>
          </Pressable>

          <Pressable
            style={styles.tabButton}
            onPress={() => onSelectTab('more')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'more' }}
            accessibilityLabel="More options"
          >
            <Animated.View style={{ opacity: inactiveOpacity(2) }}>
              <MoreIcon color={colors.navBarInactive} />
            </Animated.View>
          </Pressable>

          <Pressable
            style={styles.tabButton}
            onPress={() => onSelectTab('settings')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'settings' }}
            accessibilityLabel="Settings"
          >
            <Animated.View style={{ opacity: inactiveOpacity(3) }}>
              <SettingsIcon color={colors.navBarInactive} />
            </Animated.View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 30,
  },
  barContainer: {
    height: BAR_HEIGHT,
    position: 'relative',
  },
  pillClip: {
    width: '100%',
    height: BAR_HEIGHT,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  svgWrap: {
    height: BAR_HEIGHT,
  },
  bubble: {
    position: 'absolute',
    top: -20,
    left: 0,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
    elevation: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  bubbleIcon: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchRow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    zIndex: 5,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
