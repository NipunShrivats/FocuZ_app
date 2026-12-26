import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoadingScreen } from './components/LoadingScreen';
import { AppPickerScreen } from './screens/AppPickerScreen';
import { HomeScreen } from './screens/HomeScreen';
import { PermissionsScreen } from './screens/PermissionsScreen';

export type RootStackParamList = {
  Home: undefined;
  AppPicker: undefined;
  Permissions: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  const splashOpacity = useRef(new Animated.Value(1)).current;

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  useEffect(() => {
    if (!splashDone) {
      return;
    }
    Animated.timing(splashOpacity, {
      toValue: 0,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setShowSplash(false);
      }
    });
  }, [splashDone, splashOpacity]);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <NavigationContainer>
          <StatusBar style={showSplash ? 'light' : 'dark'} />
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
              animation: 'slide_from_right',
              animationDuration: 260,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: '#F9FAFB' },
              headerTintColor: '#111827',
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: '#F9FAFB' },
            }}
          >
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AppPicker"
              component={AppPickerScreen}
              options={{ title: 'Pick Apps' }}
            />
            <Stack.Screen
              name="Permissions"
              component={PermissionsScreen}
              options={{ title: 'Permissions' }}
            />
          </Stack.Navigator>
        </NavigationContainer>

        {showSplash ? (
          <Animated.View
            style={[styles.splashOverlay, { opacity: splashOpacity }]}
            pointerEvents={splashDone ? 'none' : 'auto'}
          >
            <LoadingScreen onFinish={handleSplashFinish} durationMs={850} />
          </Animated.View>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
  },
});
