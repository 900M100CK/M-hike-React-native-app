/**
 * Application Entry Point (App.tsx)
 *
 * Bootstraps:
 * 1. SQLite database initialization (getDatabase)
 * 2. Firebase Auth state listener (onAuthStateChanged)
 * 3. React Navigation Container + Auth Gate (RootNavigator)
 * 4. React Native Paper Provider & Safe Area Context
 */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { MD3LightTheme, PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { getDatabase } from './src/database/db';
import { RootNavigator } from './src/navigation/RootNavigator';
import { onAuthStateChanged } from './src/services/firebaseAuth';
import type { AuthUser } from './src/services/firebaseAuth';
import { colors } from './src/theme/colors';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    secondaryContainer: colors.secondaryContainer,
    background: colors.background,
    surface: colors.surface,
    error: colors.error,
    onError: colors.onError,
    outline: colors.outline,
  },
};

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function prepareApp() {
      try {
        // Initialize SQLite Database schema v4
        await getDatabase();
      } catch (e) {
        console.error('Failed to initialize database:', e);
      }

      // Listen to Firebase Auth state
      const unsubscribe = onAuthStateChanged((authUser) => {
        if (isMounted) {
          setUser(authUser);
          setInitializing(false);
        }
      });

      return unsubscribe;
    }

    const unsubPromise = prepareApp();

    return () => {
      isMounted = false;
      unsubPromise.then((unsub) => unsub && unsub());
    };
  }, []);

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <NavigationContainer>
          <RootNavigator user={user} />
          <StatusBar style="dark" />
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
