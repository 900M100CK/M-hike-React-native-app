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
  /** Optional icon or element to render on the right side of the input. */
  rightIcon?: React.ReactNode;
}

export const FormField = ({ label, error, rightIcon, style, ...textInputProps }: FormFieldProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputContainer, error != null && styles.inputError]}>
        <TextInput
          {...textInputProps}
          style={[styles.input, rightIcon ? styles.inputWithRightIcon : null, style]}
          placeholderTextColor={colors.outline}
          accessibilityLabel={label}
        />
        {rightIcon && <View style={styles.rightIconContainer}>{rightIcon}</View>}
      </View>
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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.md,
    backgroundColor: colors.surface,
  },
  input: {
    ...typography.bodyLarge,
    color: colors.onSurface,
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  inputError: {
    borderColor: colors.error,
  },
  inputWithRightIcon: {
    paddingRight: spacing.md,
  },
  rightIconContainer: {
    paddingRight: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  error: {
    ...typography.bodySmall,
    color: colors.error,
  },
});
