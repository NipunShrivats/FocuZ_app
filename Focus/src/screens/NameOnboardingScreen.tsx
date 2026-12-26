import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusLogo } from '../components/FocusLogo';
import { setUserName } from '../storage/lockStore';
import { useTheme } from '../theme/ThemeContext';

interface NameOnboardingScreenProps {
  onComplete: (name: string) => void;
  isActive?: boolean;
}

export function NameOnboardingScreen({ onComplete, isActive = true }: NameOnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (isActive) {
      const timer = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(timer);
    }
  }, [isActive]);

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, slide]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleNameChange = useCallback((value: string) => {
    const sanitized = value.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 8);
    setName(sanitized);
  }, []);

  const trimmed = name.trim();

  const handleContinue = useCallback(() => {
    if (!trimmed) {
      return;
    }
    Keyboard.dismiss();
    setUserName(trimmed);
    onComplete(trimmed);
  }, [onComplete, trimmed]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top + (keyboardVisible ? 32 : 72),
          paddingBottom: Math.max(insets.bottom, 24),
        },
        keyboardVisible ? styles.alignTop : styles.alignCenter,
      ]}
    >
      <Animated.View
        style={[
          styles.content,
          { opacity: fade, transform: [{ translateY: slide }] },
        ]}
      >
        <View style={styles.logoWrap}>
          <FocusLogo size={64} variant={colors.logoVariant} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Welcome to Focus</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Pick a nickname for your home screen
        </Text>

        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
          placeholder="Enter your nickname"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={handleNameChange}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={8}
          returnKeyType="done"
          onSubmitEditing={handleContinue}
        />
        <Text style={[styles.helperText, { color: colors.textMuted }]}>
          Max 8 characters · letters and numbers only
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.primaryBtn },
            !trimmed && styles.buttonDisabled,
            pressed && trimmed && styles.buttonPressed,
          ]}
          onPress={handleContinue}
          disabled={!trimmed}
        >
          <Text style={[styles.buttonText, { color: colors.primaryBtnText }]}>Continue</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 24,
  },
  alignCenter: {
    justifyContent: 'center',
  },
  alignTop: {
    justifyContent: 'flex-start',
  },
  content: {
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    alignItems: 'center',
  },
  logoWrap: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 6,
    marginBottom: 28,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 6,
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 18,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.35,
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
