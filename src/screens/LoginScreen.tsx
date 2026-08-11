/**
 * Email/password authentication screen.
 * Uses SafeAreaView from react-native-safe-area-context to avoid deprecation warnings.
 */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '../components/FormField';
import { signIn, signUp } from '../services/firebaseAuth';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validate = (): boolean => {
    const trimmedEmail = email.trim();
    let valid = true;

    if (!trimmedEmail) {
      setEmailError('Email is required.');
      valid = false;
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      valid = false;
    } else {
      setEmailError(undefined);
    }

    const PASSWORD_RE = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!])(?=\S+$).{8,}$/;
    if (!password) {
      setPasswordError('Password is required.');
      valid = false;
    } else if (!PASSWORD_RE.test(password)) {
      setPasswordError('Password must be at least 8 chars, contain 1 uppercase, 1 lowercase, 1 number, and 1 special char.');
      valid = false;
    } else {
      setPasswordError(undefined);
    }

    return valid;
  };

  const friendlyError = (code?: string): string => {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
        return 'Invalid email or password.';
      case 'auth/email-already-in-use':
        return 'An account already exists with this email.';
      case 'auth/weak-password':
        return 'Password must be at least 8 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please try again later.';
      case 'auth/network-request-failed':
        return 'Network error. Check your connection and try again.';
      default:
        return 'Something went wrong. Please try again.';
    }
  };

  const runAuth = async (action: 'signin' | 'signup') => {
    setFormError(null);
    if (!validate()) {
      return;
    }
    setBusy(true);
    try {
      if (action === 'signin') {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password);
      }
      // On success, the store listener will redirect automatically, but we can clear it here too
      setPassword('');
    } catch (err) {
      const code = err instanceof Error ? (err as { code?: string }).code : undefined;
      setFormError(friendlyError(code));
      setPassword(''); // clear password for security
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>MHike</Text>
            <Text style={styles.subtitle}>Your hiking companion</Text>
          </View>

          <FormField
            label="Email"
            value={email}
            onChangeText={text => {
              setEmail(text);
              if (formError) {
                setFormError(null);
              }
            }}
            error={emailError}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            editable={!busy}
          />

          <FormField
            label="Password"
            value={password}
            onChangeText={text => {
              setPassword(text);
              if (formError) {
                setFormError(null);
              }
            }}
            error={passwordError}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={() => runAuth('signin')}
            editable={!busy}
          />

          {formError != null ? (
            <Text style={styles.formError} accessibilityRole="alert">
              {formError}
            </Text>
          ) : null}

          <Pressable
            onPress={() => runAuth('signin')}
            disabled={busy}
            style={({ pressed }) => [
              styles.button,
              styles.buttonPrimary,
              pressed && styles.buttonPressed,
              busy && styles.buttonDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
            accessibilityState={{ disabled: busy }}
          >
            {busy ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.buttonPrimaryText}>Sign In</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => runAuth('signup')}
            disabled={busy}
            style={({ pressed }) => [
              styles.button,
              styles.buttonSecondary,
              pressed && styles.buttonPressed,
              busy && styles.buttonDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Create a new account"
            accessibilityState={{ disabled: busy }}
          >
            <Text style={styles.buttonSecondaryText}>Sign Up</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    gap: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
    gap: spacing.xs,
  },
  title: {
    ...typography.displaySmall,
    color: colors.primary,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: colors.onSurfaceVariant,
  },
  formError: {
    ...typography.bodyMedium,
    color: colors.error,
  },
  button: {
    minHeight: 52,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
  },
  buttonPrimaryText: {
    ...typography.labelLarge,
    color: colors.onPrimary,
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  buttonSecondaryText: {
    ...typography.labelLarge,
    color: colors.primary,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
