/**
 * Material Design 3 color palette (Forest Green light scheme).
 *
 * Exact values from plan §5 (lines 637-654). Difficulty badge colors
 * from plan §5 (lines 656-660).
 */
export const colors = {
  primary: '#386A1F',
  onPrimary: '#FFFFFF',
  primaryContainer: '#B5F29B',
  onPrimaryContainer: '#062100',
  secondary: '#55624C',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D8E7CC',
  onSecondaryContainer: '#131F0E',
  tertiary: '#38656B',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#BCEBF2',
  onTertiaryContainer: '#001F24',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  background: '#FDFDF6',
  onBackground: '#1A1C18',
  surface: '#FDFDF6',
  onSurface: '#1A1C18',
  surfaceVariant: '#E1E4D8',
  onSurfaceVariant: '#44483E',
  outline: '#75796E',
  outlineVariant: '#C5C8BC',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#2F312C',
  inverseOnSurface: '#F2F1EA',
  inversePrimary: '#9AD681',
} as const;

export const difficultyBadgeColors = {
  Easy: '#4C7A2F',
  Moderate: '#B0871A',
  Hard: '#C4571C',
  Expert: '#9E2B2B',
} as const;
