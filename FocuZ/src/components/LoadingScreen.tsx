import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

interface LoadingScreenProps {
  onFinish?: () => void;
  durationMs?: number;
}

export function LoadingScreen({ onFinish, durationMs = 950 }: LoadingScreenProps) {
  const opacity = useRef(new Animated.Value(0.85)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    const enter = Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0.65,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ),
    ]);
    enter.start();

    const timer = onFinish ? setTimeout(onFinish, durationMs) : undefined;
    return () => {
      enter.stop();
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [durationMs, onFinish, opacity, scale]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoWrap, { opacity, transform: [{ scale }] }]}>
        <Image
          source={require('../../assets/branding/focuz-lockup-dark-transparent.png')}
          style={styles.lockup}
          resizeMode="contain"
          accessibilityLabel="FocuZ by Nipun"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockup: {
    width: 240,
    height: 240,
  },
});
