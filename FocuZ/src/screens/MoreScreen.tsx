import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocuZLogo } from '../components/FocuZLogo';

interface MoreScreenProps {
  onOpenAppPicker: () => void;
  onOpenPermissions: () => void;
}

const UPCOMING_OPTIONS = [
  {
    title: 'Daily Schedules',
    description: 'Auto-block selected apps on recurring times each day.',
  },
  {
    title: 'Focus Groups',
    description: 'Bundle social, video, or gaming apps to lock in one tap.',
  },
  {
    title: 'Usage Insights',
    description: 'Track blocked attempts and daily time reclaimed.',
  },
  {
    title: 'Focus Streaks',
    description: 'Keep consecutive focus days going with milestone tracking.',
  },
];

export function MoreScreen({ onOpenAppPicker, onOpenPermissions }: MoreScreenProps) {
  const insets = useSafeAreaInsets();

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
            <Text style={styles.title}>More</Text>
            <Text style={styles.subtitle}>Quick actions &amp; upcoming tools</Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 14) + 104 }}
      >
        <Text style={styles.sectionLabel}>Quick Actions</Text>
        <View style={styles.cardGroup}>
          <Pressable
            style={({ pressed }) => [styles.actionRow, pressed && styles.rowPressed]}
            onPress={onOpenAppPicker}
          >
            <View style={styles.actionText}>
              <Text style={styles.cardTitle}>Pick &amp; Lock Apps</Text>
              <Text style={styles.cardHint}>Browse installed apps or extend active locks</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            style={({ pressed }) => [styles.actionRow, pressed && styles.rowPressed]}
            onPress={onOpenPermissions}
          >
            <View style={styles.actionText}>
              <Text style={styles.cardTitle}>Check Permissions</Text>
              <Text style={styles.cardHint}>Verify Usage Access &amp; Overlay status</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Coming Soon</Text>
        <View style={styles.grid}>
          {UPCOMING_OPTIONS.map((item) => (
            <View key={item.title} style={styles.optionCard}>
              <View style={styles.optionHeader}>
                <Text style={styles.optionTitle}>{item.title}</Text>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonText}>Soon</Text>
                </View>
              </View>
              <Text style={styles.optionDescription}>{item.description}</Text>
            </View>
          ))}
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
  cardGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  rowPressed: {
    opacity: 0.65,
  },
  actionText: {
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  cardHint: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 2,
  },
  actionArrow: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF8A00',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  grid: {
    gap: 10,
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 15,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  soonBadge: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  soonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  optionDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
});
