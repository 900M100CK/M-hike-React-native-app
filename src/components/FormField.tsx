/**
 * Labelled TextInput with inline validation error (plan §2 line 101, §3
 * line 264).
 *
 * Renders a label above the input and, when `error` is set, red text below
 * it. All remaining props are passed through to the underlying TextInput so
 * forms can wire controlled values via onChangeText.
 */
import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface FormFieldProps extends TextInputProps {
  /** Label shown above the input. */
  label: string;
  /** Inline validation message; rendered in red below the input when set. */
  error?: string;
}

export const FormField = ({ label, error, style, ...textInputProps }: FormFieldProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...textInputProps}
        style={[styles.input, error != null && styles.inputError, style]}
        placeholderTextColor={colors.outline}
        accessibilityLabel={label}
      />
      {error != null ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    ...typography.labelLarge,
    color: colors.onSurface,
  },
  input: {
    ...typography.bodyLarge,
    color: colors.onSurface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  inputError: {
    borderColor: colors.error,
  },
  error: {
    ...typography.bodySmall,
    color: colors.error,
  },
});
