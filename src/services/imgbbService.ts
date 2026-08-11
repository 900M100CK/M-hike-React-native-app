/**
 * ImgBB Image Upload Service
 * API Key: 2ea4985346df75ad3ea1619d50d811f3
 * Upload URL: https://api.imgbb.com/1/upload
 */
import * as FileSystem from 'expo-file-system';

export const IMGBB_API_KEY = process.env.EXPO_PUBLIC_IMGBB_API_KEY || '';
export const IMGBB_UPLOAD_URL = `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`;

/**
 * Uploads a local image file URI to ImgBB cloud storage.
 * Returns the hosted ImgBB image URL (e.g. https://i.ibb.co/...),
 * or the original URI if upload fails or is already a web URL.
 */
export const uploadToImgBB = async (localUri: string): Promise<string> => {
  if (!localUri) return localUri;

  // Already a remote URL
  if (localUri.startsWith('http://') || localUri.startsWith('https://')) {
    return localUri;
  }

  try {
    // Read the file as Base64 to bypass multipart form-data MIME/filename issues with ImgBB
    const base64 = await FileSystem.readAsStringAsync(localUri, { 
      encoding: FileSystem.EncodingType.Base64 
    });

    const formData = new FormData();
    formData.append('image', base64);

    const response = await fetch(IMGBB_UPLOAD_URL, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json',
      }
    });

    const json = await response.json();
    if (json.success && json.data && json.data.url) {
      console.log('[ImgBB Service] Successfully uploaded to:', json.data.url);
      return json.data.url;
    }
    console.warn('[ImgBB Service] Server responded with unexpected body:', json);
  } catch (error) {
    console.warn('[ImgBB Service] Upload failed, falling back to local URI:', error);
  }

  return localUri;
};
