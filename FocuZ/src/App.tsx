import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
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
  const [isLoading, setIsLoading] = useState(true);
  const handleLoaded = useCallback(() => setIsLoading(false), []);

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <LoadingScreen onFinish={handleLoaded} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <Stack.Navigator initialRouteName="Home">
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
    </SafeAreaProvider>
  );
}
