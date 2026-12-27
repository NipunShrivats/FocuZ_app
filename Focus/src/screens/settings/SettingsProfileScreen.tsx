import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../App';
import { getUserName, setUserName } from '../../storage/lockStore';
import { useTheme } from '../../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'SettingsProfile'>;

export function SettingsProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [nameDraft, setNameDraft] = useState(() => getUserName());

  const handleChange = useCallback((value: string) => {
    const sanitized = value.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 8);
    setNameDraft(sanitized);
  }, []);

  const trimmed = nameDraft.trim().slice(0, 8);

  const handleSave = useCallback(() => {
    if (!trimmed) {
      return;
    }
    Keyboard.dismiss();
    setUserName(trimmed);
    navigation.goBack();
  }, [navigation, trimmed]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={{
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16) + 24,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Nick name</Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.inputBorder, backgroundColor: colors.bg },
          ]}
          value={nameDraft}
          onChangeText={handleChange}
          placeholder="Enter nick name"
          placeholderTextColor={colors.textMuted}
          autoFocus
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={8}
          returnKeyType="done"
          onSubmitEditing={handleSave}
        />
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          Shown in your home screen greeting · max 8 characters (letters and numbers only).
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.saveBtn,
          { backgroundColor: colors.primaryBtn },
          !trimmed && styles.disabled,
          pressed && trimmed && styles.pressed,
        ]}
        onPress={handleSave}
        disabled={!trimmed}
      >
        <Text style={[styles.saveBtnText, { color: colors.primaryBtnText }]}>Save</Text>
      </Pressable>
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
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    fontWeight: '500',
  },
  hint: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 10,
  },
  saveBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
});
