import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Animated, Easing, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBlockerBridge } from './bridge/AppBlockerBridge';
import { LoadingScreen } from './components/LoadingScreen';
import { AppPickerScreen } from './screens/AppPickerScreen';
import { GroupEditorScreen } from './screens/GroupEditorScreen';
import { MainTabsScreen } from './screens/MainTabsScreen';
import { NameOnboardingScreen } from './screens/NameOnboardingScreen';
import { PermissionsScreen } from './screens/PermissionsScreen';
import { SettingsAboutScreen } from './screens/settings/SettingsAboutScreen';
import { SettingsAppearanceScreen } from './screens/settings/SettingsAppearanceScreen';
import { SettingsFocusDefaultsScreen } from './screens/settings/SettingsFocusDefaultsScreen';
import { SettingsHapticsScreen } from './screens/settings/SettingsHapticsScreen';
import { SettingsProfileScreen } from './screens/settings/SettingsProfileScreen';
import { SettingsSystemAccessScreen } from './screens/settings/SettingsSystemAccessScreen';
import { getStoredLocks, getUserName } from './storage/lockStore';
import { ThemeProvider, useTheme } from './theme/ThemeContext';
import {
  syncHapticConfigToNative,
  triggerTenSecondsLeftHaptic,
} from './utils/haptics';

export type RootStackParamList = {
  Main: undefined;
  AppPicker: undefined;
  GroupEditor: { groupId?: string };
  Permissions: undefined;
  SettingsAppearance: undefined;
  SettingsHaptics: undefined;
  SettingsProfile: undefined;
  SettingsSystemAccess: undefined;
  SettingsFocusDefaults: undefined;
  SettingsAbout: undefined;
};

type StartupStep = 'checking' | 'permissions' | 'name' | 'main';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppContent() {
  const { colors } = useTheme();
  const [showSplash, setShowSplash] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  const [step, setStep] = useState<StartupStep>('checking');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const splashOpacity = useRef(new Animated.Value(1)).current;
  const stepOpacity = useRef(new Animated.Value(1)).current;
  const warnedBucketsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    syncHapticConfigToNative();

    const checkTenSecondWarnings = () => {
      if (AppState.currentState !== 'active') {
        return;
      }
      const now = Date.now();
      const currentSecond = Math.floor(now / 1000);
      const warned = warnedBucketsRef.current;

      for (const bucket of warned) {
        if (bucket < currentSecond - 5) {
          warned.delete(bucket);
        }
      }

      const locks = getStoredLocks();
      for (const lock of locks) {
        const remainingMs = lock.unlockAt - now;
        if (remainingMs > 8000 && remainingMs <= 10000) {
          const bucket = Math.floor(lock.unlockAt / 1000);
          if (!warned.has(bucket)) {
            warned.add(bucket);
            triggerTenSecondsLeftHaptic();
          }
        }
      }
    };

    const timer = setInterval(checkTenSecondWarnings, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    const resolveInitialStep = async () => {
      try {
        const perms = await AppBlockerBridge.checkPermissions();
        if (!mounted) {
          return;
        }
        if (!(perms.usageAccessGranted && perms.overlayGranted)) {
          setStep('permissions');
          return;
        }
      } catch {
        if (!mounted) {
          return;
        }
        setStep('permissions');
        return;
      }

      setStep(getUserName().length === 0 ? 'name' : 'main');
    };

    void resolveInitialStep();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  const transitionToStep = useCallback(
    (next: StartupStep) => {
      setIsTransitioning(true);
      Animated.timing(stepOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setStep(next);
          setIsTransitioning(false);
          stepOpacity.setValue(1);
        }
      });
    },
    [stepOpacity]
  );

  const handlePermissionsComplete = useCallback(() => {
    transitionToStep(getUserName().length === 0 ? 'name' : 'main');
  }, [transitionToStep]);

  const handleNameComplete = useCallback(() => {
    transitionToStep('main');
  }, [transitionToStep]);

  useEffect(() => {
    if (!splashDone || step === 'checking') {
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
  }, [splashDone, splashOpacity, step]);

  const activeStatusStyle = showSplash ? 'light' : colors.statusBarStyle;

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {step === 'main' ? (
        <NavigationContainer>
          <StatusBar style={activeStatusStyle} />
          <Stack.Navigator
            initialRouteName="Main"
            screenOptions={{
              animation: 'slide_from_right',
              animationDuration: 260,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colors.bg },
              headerTintColor: colors.text,
              headerTitleStyle: { fontWeight: '700', color: colors.text },
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen
              name="Main"
              component={MainTabsScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AppPicker"
              component={AppPickerScreen}
              options={{ title: 'Pick Apps' }}
            />
            <Stack.Screen
              name="GroupEditor"
              component={GroupEditorScreen}
              options={{ title: 'New Group' }}
            />
            <Stack.Screen
              name="Permissions"
              component={PermissionsScreen}
              options={{ title: 'Permissions' }}
            />
            <Stack.Screen
              name="SettingsAppearance"
              component={SettingsAppearanceScreen}
              options={{ title: 'Appearance' }}
            />
            <Stack.Screen
              name="SettingsHaptics"
              component={SettingsHapticsScreen}
              options={{ title: 'Haptics' }}
            />
            <Stack.Screen
              name="SettingsProfile"
              component={SettingsProfileScreen}
              options={{ title: 'Profile' }}
            />
            <Stack.Screen
              name="SettingsSystemAccess"
              component={SettingsSystemAccessScreen}
              options={{ title: 'System Access' }}
            />
            <Stack.Screen
              name="SettingsFocusDefaults"
              component={SettingsFocusDefaultsScreen}
              options={{ title: 'Focus Defaults' }}
            />
            <Stack.Screen
              name="SettingsAbout"
              component={SettingsAboutScreen}
              options={{ title: 'About' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      ) : step === 'permissions' ? (
        <Animated.View
          style={[styles.stepWrap, { opacity: stepOpacity }]}
          pointerEvents={isTransitioning ? 'none' : 'auto'}
        >
          <StatusBar style={activeStatusStyle} />
          <PermissionsScreen onContinue={handlePermissionsComplete} />
        </Animated.View>
      ) : step === 'name' ? (
        <Animated.View
          style={[styles.stepWrap, { opacity: stepOpacity }]}
          pointerEvents={isTransitioning ? 'none' : 'auto'}
        >
          <StatusBar style={activeStatusStyle} />
          <NameOnboardingScreen onComplete={handleNameComplete} isActive={!showSplash} />
        </Animated.View>
      ) : null}

      {showSplash ? (
        <Animated.View
          style={[styles.splashOverlay, { opacity: splashOpacity }]}
          pointerEvents={splashDone && step !== 'checking' ? 'none' : 'auto'}
        >
          <LoadingScreen onFinish={handleSplashFinish} durationMs={850} />
        </Animated.View>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stepWrap: {
    flex: 1,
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
