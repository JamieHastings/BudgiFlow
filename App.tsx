import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useBudgetStore } from './src/store/budgetStore';
import { useGamificationStore } from './src/store/gamificationStore';
import { useUserStore } from './src/store/userStore';
import { AppNavigator } from './src/navigation/AppNavigator';
import { Colors } from './src/constants/theme';
import { ensureAuth } from './src/utils/supabase';

export default function App() {
  const { init: initBudget, isLoading } = useBudgetStore();
  const { init: initGamification } = useGamificationStore();
  const { init: initUser } = useUserStore();

  useEffect(() => {
    ensureAuth().then(() => {
      Promise.all([initBudget(), initGamification(), initUser()]);
    });
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
