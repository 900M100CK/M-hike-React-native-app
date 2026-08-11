/**
 * Photo capture & ImgBB Upload control.
 *
 * Renders camera and gallery selection buttons plus photo preview.
 * When a photo is captured or selected, uploads to ImgBB (api = 2ea4985346df75ad3ea1619d50d811f3)
 * and passes the ImgBB URL upward through onPhotoChange.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Icon } from 'react-native-paper';
import { takePhoto, pickImageFromLibrary } from '../utils/imageUtils';
import { uploadToImgBB } from '../services/imgbbService';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface PhotoCaptureProps {
  /** Permanent file:// or https:// ImgBB URI of the photo, or null when empty. */
  photoUri: string | null;
  /** Reports the new photo URI, or null after the photo is removed. */
  onPhotoChange: (uri: string | null) => void;
  /** Reports when an upload is in progress. */
  onBusyChange?: (busy: boolean) => void;
}

export const PhotoCapture = ({
  photoUri,
  onPhotoChange,
  onBusyChange,
}: PhotoCaptureProps) => {
  const [busy, setInternalBusy] = useState(false);
  const [statusText, setStatusText] = useState<string>('');

  const setBusy = (isBusy: boolean) => {
    setInternalBusy(isBusy);
    if (onBusyChange) onBusyChange(isBusy);
  };

  // Handle Android Activity destruction recovery (when RAM low and camera app destroyed main activity)
  useEffect(() => {
    let active = true;
    async function checkPendingResult() {
      try {
        const pending = await ImagePicker.getPendingResultAsync();
        if (
          pending &&
          !('canceled' in pending && pending.canceled) &&
          'assets' in pending &&
          pending.assets &&
          pending.assets.length > 0
        ) {
          const uri = pending.assets[0]?.uri;
          if (uri && active) {
            processAndUploadPhoto(uri);
          }
        }
      } catch (err) {
        console.warn('[PhotoCapture] Pending result check error:', err);
      }
    }
    checkPendingResult();
    return () => {
      active = false;
    };
  }, []);

  const processAndUploadPhoto = async (localUri: string | null) => {
    if (!localUri) return;
    // Set local photo URI immediately so preview & form state update without waiting for cloud upload
    onPhotoChange(localUri);

    setStatusText('Syncing photo...');
    try {
      const imgbbUrl = await uploadToImgBB(localUri);
      if (imgbbUrl && imgbbUrl !== localUri) {
        onPhotoChange(imgbbUrl);
      }
    } catch (err) {
      console.warn('[PhotoCapture] ImgBB upload error, using local photo URI:', err);
    } finally {
      setStatusText('');
    }
  };

  const handleCapture = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await takePhoto();
      if (uri) {
        await processAndUploadPhoto(uri);
      }
    } catch (err) {
      console.error('[PhotoCapture] handleCapture error:', err);
    } finally {
      setBusy(false);
    }
  };

  const handlePickFromLibrary = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await pickImageFromLibrary();
      if (uri) {
        await processAndUploadPhoto(uri);
      }
    } catch (err) {
      console.error('[PhotoCapture] handlePickFromLibrary error:', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      {photoUri ? (
        <View style={styles.previewContainer}>
          <Image
            source={{ uri: photoUri }}
            style={styles.preview}
            resizeMode="cover"
            accessibilityLabel="Captured photo"
          />
          {photoUri.startsWith('http') && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Cloud Hosted (ImgBB)</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Icon source="camera-outline" size={40} color={colors.outline} />
          <Text style={styles.placeholderText}>No photo selected</Text>
        </View>
      )}

      {busy ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="small" />
          <Text style={styles.statusText}>{statusText || 'Processing photo...'}</Text>
        </View>
      ) : (
        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleCapture}
            style={({ pressed }) => [
              styles.button,
              styles.flexButton,
              pressed && styles.buttonDimmed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Take photo with camera"
          >
            <Icon source="camera" size={18} color={colors.onPrimary} />
            <Text style={styles.buttonLabel}>
              {photoUri ? 'Retake Photo' : 'Take Photo'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handlePickFromLibrary}
            style={({ pressed }) => [
              styles.buttonSecondary,
              styles.flexButton,
              pressed && styles.buttonDimmed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Choose photo from gallery"
          >
            <Icon source="image" size={18} color={colors.primary} />
            <Text style={styles.buttonSecondaryLabel}>Gallery</Text>
          </Pressable>
        </View>
      )}

      {photoUri && !busy ? (
        <Pressable
          onPress={() => onPhotoChange(null)}
          style={({ pressed }) => [styles.removeButton, pressed && styles.removePressed]}
          accessibilityRole="button"
          accessibilityLabel="Remove photo"
        >
          <Text style={styles.removeLabel}>Remove photo</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  previewContainer: {
    position: 'relative',
  },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  badge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  placeholder: {
    width: '100%',
    height: 180,
    borderRadius: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.outline,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  placeholderText: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  statusText: {
    ...typography.bodyMedium,
    color: colors.primary,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  button: {
    minHeight: 48,
    borderRadius: spacing.xl,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  buttonSecondary: {
    minHeight: 48,
    borderRadius: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  buttonDimmed: {
    opacity: 0.7,
  },
  buttonLabel: {
    ...typography.labelLarge,
    color: colors.onPrimary,
  },
  buttonSecondaryLabel: {
    ...typography.labelLarge,
    color: colors.primary,
  },
  removeButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.xl,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  removePressed: {
    backgroundColor: colors.surfaceVariant,
  },
  removeLabel: {
    ...typography.labelLarge,
    color: colors.onSurface,
  },
});
