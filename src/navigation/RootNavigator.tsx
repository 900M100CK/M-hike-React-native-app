/**
 * Auth-gated root native stack (plan §3 lines 124-125, 369-380).
 *
 * Owns the NavigationContainer child stack. Auth state lives in App.tsx
 * (useState + onAuthStateChanged); when `user` is null only the Login
 * screen is registered, otherwise the full authenticated stack is shown.
 * The Logout header action calls `signOut()`; the auth listener in App.tsx
 * fires and collapses the navigator back to Login.
 *
 * Uses React Navigation v7 native stack (package.json has @react-navigation/
 * native ^7.3.14 and native-stack ^7.18.6; the plan's v6 dependency lines
 * are stale and not followed).
 */
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { signOut } from '../services/firebaseAuth';
import type { AuthUser } from '../services/firebaseAuth';
import type { RootStackParamList } from './types';

import LoginScreen from '../screens/LoginScreen';
import HikeListScreen from '../screens/HikeListScreen';
import HikeDetailScreen from '../screens/HikeDetailScreen';
import AddHikeScreen from '../screens/AddHikeScreen';
import AddObservationScreen from '../screens/AddObservationScreen';
import HikeMapScreen from '../screens/HikeMapScreen';
import SearchFilterScreen from '../screens/SearchFilterScreen';

import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface RootNavigatorProps {
  /** The signed-in Firebase user, or null when signed out. */
  user: AuthUser | null;
}

export const RootNavigator = ({ user }: RootNavigatorProps) => {
  return (
    <Stack.Navigator>
      {user ? (
        <>
          <Stack.Screen
            name="HikeList"
            component={HikeListScreen}
            options={{
              title: 'Hikes',
              headerRight: () => (
                <Pressable
                  onPress={() => signOut()}
                  style={({ pressed }) => [
                    styles.logoutButton,
                    pressed && styles.logoutPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Log out"
                >
                  <Text style={styles.logoutText}>Logout</Text>
                </Pressable>
              ),
            }}
          />
          <Stack.Screen
            name="HikeDetail"
            component={HikeDetailScreen}
            options={{ title: 'Hike Details' }}
          />
          <Stack.Screen
            name="AddHike"
            component={AddHikeScreen}
            options={{ title: 'Add Hike' }}
          />
          <Stack.Screen
            name="AddObservation"
            component={AddObservationScreen}
            options={{ title: 'Add Observation' }}
          />
          <Stack.Screen
            name="HikeMap"
            component={HikeMapScreen}
            options={{ title: 'Hike Map' }}
          />
          <Stack.Screen
            name="SearchFilter"
            component={SearchFilterScreen}
            options={{ title: 'Search & Filter' }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  logoutButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.sm,
    minHeight: 48,
    justifyContent: 'center',
  },
  logoutPressed: {
    backgroundColor: colors.surfaceVariant,
  },
  logoutText: {
    ...typography.labelLarge,
    color: colors.primary,
  },
});
