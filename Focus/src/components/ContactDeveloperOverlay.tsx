import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { FocusLogo } from './FocusLogo';
import { useTheme } from '../theme/ThemeContext';

interface ContactDeveloperOverlayProps {
  visible: boolean;
  onClose: () => void;
}

interface SocialLink {
  id: 'linkedin' | 'github' | 'instagram';
  label: string;
  handle: string;
  url: string;
  accent: string;
}

const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'in/nipun-shrivats',
    url: 'https://www.linkedin.com/in/nipun-shrivats/',
    accent: '#0A66C2',
  },
  {
    id: 'github',
    label: 'GitHub',
    handle: '@NipunShrivats',
    url: 'https://github.com/NipunShrivats',
    accent: '#111827',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@nipun.y2k',
    url: 'https://www.instagram.com/nipun.y2k/',
    accent: '#E1306C',
  },
];

function SocialIcon({ id, color }: { id: SocialLink['id']; color: string }) {
  if (id === 'linkedin') {
    return (
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Rect x={3} y={3} width={18} height={18} rx={4} stroke={color} strokeWidth={1.9} />
        <Path d="M8 10.5V16.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
        <Circle cx={8} cy={7.8} r={1.1} fill={color} />
        <Path
          d="M12 16.5V10.5M12 12.8C12 11.4 13.1 10.5 14.3 10.5C15.6 10.5 16.5 11.4 16.5 12.9V16.5"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (id === 'github') {
    return (
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
          d="M9 19c-4 1.2-4-2-6-2.5M15 21v-3.5a3.2 3.2 0 0 0-.9-2.5c3-.3 6.2-1.5 6.2-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6s-1.2-.4-3.8 1.4a13 13 0 0 0-7 0C5.4 2.7 4.2 3.1 4.2 3.1a4.8 4.8 0 0 0-.1 3.6 5.2 5.2 0 0 0-1.4 3.6c0 5.2 3.2 6.4 6.2 6.7a3.2 3.2 0 0 0-.9 2.5V21"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={3} width={18} height={18} rx={5} stroke={color} strokeWidth={1.9} />
      <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={1.9} />
      <Circle cx={17.2} cy={6.8} r={1.1} fill={color} />
    </Svg>
  );
}

export function ContactDeveloperOverlay({ visible, onClose }: ContactDeveloperOverlayProps) {
  const { colors, isDark } = useTheme();
  const [rendered, setRendered] = useState(visible);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.94)).current;
  const cardTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.setValue(0);
      cardScale.setValue(0.94);
      cardTranslateY.setValue(20);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardScale, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardTranslateY, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 170,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardScale, {
          toValue: 0.95,
          duration: 170,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardTranslateY, {
          toValue: 16,
          duration: 170,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setRendered(false);
        }
      });
    }
  }, [backdropOpacity, cardScale, cardTranslateY, rendered, visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose, visible]);

  const handleOpenLink = async (item: SocialLink) => {
    try {
      await Linking.openURL(item.url);
    } catch {
      Alert.alert(`Cannot open ${item.label}`, item.url);
    }
  };

  if (!rendered) {
    return null;
  }

  return (
    <Animated.View
      style={[styles.backdrop, { backgroundColor: colors.backdrop, opacity: backdropOpacity }]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <Pressable style={styles.dismissArea} onPress={onClose} />
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isDark ? 1 : 0,
            transform: [{ translateY: cardTranslateY }, { scale: cardScale }],
          },
        ]}
      >
        <View style={styles.header}>
          <FocusLogo size={40} variant={colors.logoVariant} />
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>Contact Developer</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Nipun Shrivats · Creator of Focus
            </Text>
          </View>
        </View>

        <View style={styles.linkList}>
          {SOCIAL_LINKS.map((item) => {
            const iconColor = item.id === 'github' && isDark ? '#F9FAFB' : item.accent;
            return (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.linkRow,
                  { backgroundColor: colors.bg, borderColor: colors.border },
                  pressed && styles.linkRowPressed,
                ]}
                onPress={() => void handleOpenLink(item)}
                accessibilityRole="link"
                accessibilityLabel={`${item.label} ${item.handle}`}
              >
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <SocialIcon id={item.id} color={iconColor} />
                </View>
                <View style={styles.linkText}>
                  <Text style={[styles.linkLabel, { color: colors.text }]}>{item.label}</Text>
                  <Text style={[styles.linkHandle, { color: colors.textMuted }]}>{item.handle}</Text>
                </View>
                <Text style={[styles.arrow, { color: colors.accent }]}>↗</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.closeButton,
            { backgroundColor: colors.primaryBtn },
            pressed && styles.closeButtonPressed,
          ]}
          onPress={onClose}
        >
          <Text style={[styles.closeButtonText, { color: colors.primaryBtnText }]}>Close</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 60,
  },
  dismissArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  linkList: {
    gap: 10,
    marginBottom: 16,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  linkRowPressed: {
    transform: [{ scale: 0.98 }],
    backgroundColor: '#F3F4F6',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  linkText: {
    flex: 1,
  },
  linkLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  linkHandle: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 1,
  },
  arrow: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FF8A00',
    marginLeft: 8,
  },
  closeButton: {
    backgroundColor: '#000000',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeButtonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
});
