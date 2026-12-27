import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '../../theme/ThemeContext';

function SunIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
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
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SettingsAppearanceScreen() {
  const insets = useSafeAreaInsets();
  const { mode, colors, setMode } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={{
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16) + 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Theme</Text>
      <View
        style={[
          styles.cardGroup,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable
          style={({ pressed }) => [styles.optionRow, pressed && styles.rowPressed]}
          onPress={() => setMode('light')}
          accessibilityRole="radio"
          accessibilityState={{ selected: mode === 'light' }}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
            <SunIcon color={mode === 'light' ? colors.accent : colors.textMuted} />
          </View>
          <View style={styles.optionText}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Light</Text>
            <Text style={[styles.rowHint, { color: colors.textMuted }]}>
              Bright, crisp interface for daytime focus
            </Text>
          </View>
          <View
            style={[
              styles.radioOuter,
              { borderColor: mode === 'light' ? colors.accent : colors.inputBorder },
            ]}
          >
            {mode === 'light' ? (
              <View style={[styles.radioInner, { backgroundColor: colors.accent }]} />
            ) : null}
          </View>
        </Pressable>

        <View style={[styles.divider, { backgroundColor: colors.divider }]} />

        <Pressable
          style={({ pressed }) => [styles.optionRow, pressed && styles.rowPressed]}
          onPress={() => setMode('dark')}
          accessibilityRole="radio"
          accessibilityState={{ selected: mode === 'dark' }}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
            <MoonIcon color={mode === 'dark' ? colors.accent : colors.textMuted} />
          </View>
          <View style={styles.optionText}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Dark</Text>
            <Text style={[styles.rowHint, { color: colors.textMuted }]}>
              Easy on the eyes in low light
            </Text>
          </View>
          <View
            style={[
              styles.radioOuter,
              { borderColor: mode === 'dark' ? colors.accent : colors.inputBorder },
            ]}
          >
            {mode === 'dark' ? (
              <View style={[styles.radioInner, { backgroundColor: colors.accent }]} />
            ) : null}
          </View>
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
    marginTop: 4,
    paddingHorizontal: 4,
  },
  cardGroup: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: {
    opacity: 0.7,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowHint: {
    fontSize: 12.5,
    marginTop: 2,
  },
  divider: {
    height: 1,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 999,
  },
});
