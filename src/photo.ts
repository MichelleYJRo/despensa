import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type PhotoSource = 'camera' | 'library';

export type PickResult = { uri: string } | { error: string } | null;

const PHOTO_DIR = `${FileSystem.documentDirectory ?? ''}fotos/`;

/**
 * Lets the user take or choose a photo and returns a URI that stays valid after the
 * app restarts. Returns null when the user cancels.
 */
export async function pickPhoto(source: PhotoSource): Promise<PickResult> {
  const perm =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    return {
      error:
        source === 'camera'
          ? 'Sem permissão para usar a câmera. Libere nas configurações do aparelho.'
          : 'Sem permissão para acessar as fotos. Libere nas configurações do aparelho.',
    };
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    // Small enough to keep storage light, big enough for a phone screen.
    quality: 0.6,
  };
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets?.[0]) return null;

  const uri = res.assets[0].uri;
  // On the web the picker already returns a data: URI that can be stored as is.
  if (Platform.OS === 'web') return { uri };

  // The picker's file lives in the cache, which the system may clear: keep a copy.
  try {
    await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
    const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
    const dest = `${PHOTO_DIR}${Date.now()}.${ext}`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    return { uri: dest };
  } catch {
    return { error: 'Não foi possível salvar a foto.' };
  }
}

/** Deletes a photo saved by pickPhoto. Does nothing for other URIs. */
export async function deletePhoto(uri: string | null | undefined) {
  if (!uri || Platform.OS === 'web' || !uri.startsWith(PHOTO_DIR)) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // A leftover file is harmless.
  }
}
