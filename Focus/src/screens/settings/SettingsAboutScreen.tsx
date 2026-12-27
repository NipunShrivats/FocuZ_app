import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContactDeveloperOverlay } from '../../components/ContactDeveloperOverlay';
import { useTheme } from '../../theme/ThemeContext';

const GITHUB_REPO_URL = 'https://github.com/NipunShrivats/FocuZ_app';

export function SettingsAboutScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [contactVisible, setContactVisible] = useState(false);

  const handleOpenUpdates = useCallback(async () => {
    try {
      await Linking.openURL(GITHUB_REPO_URL);
    } catch {
      Alert.alert('Cannot open GitHub', GITHUB_REPO_URL);
    }
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>App Info</Text>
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
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Links</Text>
        <View
          style={[
            styles.cardGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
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
            <Text style={[styles.arrow, { color: colors.accent }]}>↗</Text>
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <Pressable
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
            onPress={() => setContactVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Contact Developer"
          >
            <Text style={[styles.rowTitle, { color: colors.text }]}>Contact Developer</Text>
            <Text style={[styles.arrow, { color: colors.accent }]}>→</Text>
          </Pressable>
        </View>
      </ScrollView>

      <ContactDeveloperOverlay
        visible={contactVisible}
        onClose={() => setContactVisible(false)}
      />
    </View>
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
    marginTop: 6,
    paddingHorizontal: 4,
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
  rowPressed: {
    opacity: 0.7,
  },
  cardInfo: {
    flex: 1,
    marginRight: 12,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  cardHint: {
    fontSize: 12.5,
    marginTop: 2,
  },
  divider: {
    height: 1,
  },
  arrow: {
    fontSize: 17,
    fontWeight: '700',
  },
});
