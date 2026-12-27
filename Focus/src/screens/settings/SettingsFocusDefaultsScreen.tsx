import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isPersistentStorageAvailable } from '../../storage/lockStore';
import { useTheme } from '../../theme/ThemeContext';

export function SettingsFocusDefaultsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={{
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16) + 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Rules &amp; Engine</Text>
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
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  divider: {
    height: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
  },
});
