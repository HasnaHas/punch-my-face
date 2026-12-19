import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { requireStorage } from './firebase';
import { sanitizeFileName, validateImageDimensions } from '../utils/validators';

export interface UploadImageResult {
  storagePath: string;
  downloadURL: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

/**
 * Upload an image to a PRIVATE per-user path in Firebase Storage.
 * Registered users store under `users/{uid}/photos/`, guests under `users/{uid}/temp/`.
 */
export async function uploadUserImage(
  uid: string,
  file: File,
  isGuest: boolean,
  onProgress?: (percent: number) => void
): Promise<UploadImageResult> {
  const validation = await validateImageDimensions(file);
  if (!validation.valid || !validation.width || !validation.height) {
    throw new Error(validation.error || 'Invalid image file.');
  }

  const storage = requireStorage();
  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const folder = isGuest ? 'temp' : 'photos';
  const storagePath = `users/${uid}/${folder}/${uniquePrefix}-${safeName}`;
  const storageRef = ref(storage, storagePath);

  const metadata = {
    contentType: file.type || 'image/jpeg',
    customMetadata: {
      ownerUid: uid,
      originalName: safeName,
    },
  };

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, metadata);

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        reject(new Error(error.message || 'Upload failed. Please try again.'));
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(task.snapshot.ref);
          resolve({
            storagePath,
            downloadURL,
            fileName: safeName,
            mimeType: metadata.contentType,
            sizeBytes: file.size,
            width: validation.width!,
            height: validation.height!,
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteStorageFile(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const storage = requireStorage();
  const fileRef = ref(storage, storagePath);
  try {
    await deleteObject(fileRef);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    // Ignore if already removed by Cloud Function trigger or manually
    if (code !== 'storage/object-not-found') {
      throw err;
    }
  }
}
