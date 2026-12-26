import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, type TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeContext';

interface TypewriterTextProps {
  text: string;
  style?: TextStyle;
  typeSpeedMs?: number;
  deleteSpeedMs?: number;
  holdDurationMs?: number;
  pauseBeforeRetypeMs?: number;
}

/**
 * Looping typewriter effect that smoothly types out `text`, pauses with a
 * blinking cursor, deletes character-by-character, and repeats.
 */
export function TypewriterText({
  text,
  style,
  typeSpeedMs = 80,
  deleteSpeedMs = 45,
  holdDurationMs = 1500,
  pauseBeforeRetypeMs = 380,
}: TypewriterTextProps) {
  const { colors } = useTheme();
  const [displayed, setDisplayed] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(true);

  useEffect(() => {
    setDisplayed('');
    setIsDeleting(false);
  }, [text]);

  useEffect(() => {
    const blink = setInterval(() => {
      setCursorVisible((prev) => !prev);
    }, 480);
    return () => clearInterval(blink);
  }, []);

  useEffect(() => {
    if (!text) {
      return;
    }

    let timeout: ReturnType<typeof setTimeout>;

    if (!isDeleting && displayed.length < text.length) {
      timeout = setTimeout(() => {
        setDisplayed(text.slice(0, displayed.length + 1));
      }, typeSpeedMs);
    } else if (!isDeleting && displayed.length === text.length) {
      timeout = setTimeout(() => {
        setIsDeleting(true);
      }, holdDurationMs);
    } else if (isDeleting && displayed.length > 0) {
      timeout = setTimeout(() => {
        setDisplayed(text.slice(0, displayed.length - 1));
      }, deleteSpeedMs);
    } else {
      timeout = setTimeout(() => {
        setIsDeleting(false);
      }, pauseBeforeRetypeMs);
    }

    return () => clearTimeout(timeout);
  }, [deleteSpeedMs, displayed, holdDurationMs, isDeleting, pauseBeforeRetypeMs, text, typeSpeedMs]);

  return (
    <Text style={[styles.text, { color: colors.text }, style]} accessibilityLabel={text}>
      {displayed}
      <Text style={[styles.cursor, !cursorVisible && styles.cursorHidden]}>|</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    minHeight: 34,
    letterSpacing: -0.3,
  },
  cursor: {
    color: '#FF8A00',
    fontWeight: '400',
  },
  cursorHidden: {
    opacity: 0,
  },
});
