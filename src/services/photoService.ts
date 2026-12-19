import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  increment,
} from 'firebase/firestore';
import { requireFirestore } from './firebase';
import { uploadUserImage, deleteStorageFile } from './storageService';
import type { SavedPhoto } from '../types';
import { sanitizeDisplayName } from '../utils/validators';

const COLLECTION = 'savedPhotos';

/**
 * Uploads an image to private Firebase Storage and creates a `savedPhotos/{photoId}` record.
 * Only permitted for registered (non-anonymous) users by both client check & Firestore/Storage rules.
 */
export async function savePhotoForUser(
  uid: string,
  file: File,
  label?: string,
  onProgress?: (percent: number) => void
): Promise<SavedPhoto> {
  const uploaded = await uploadUserImage(uid, file, false, onProgress);
  const db = requireFirestore();
  const createdAt = new Date().toISOString();

  const cleanLabel =
    sanitizeDisplayName(label || file.name.replace(/\.[^.]+$/, '')) || 'Saved Face';

  const payload = {
    ownerUid: uid,
    label: cleanLabel,
    fileName: uploaded.fileName,
    storagePath: uploaded.storagePath,
    downloadURL: uploaded.downloadURL,
    mimeType: uploaded.mimeType,
    sizeBytes: uploaded.sizeBytes,
    width: uploaded.width,
    height: uploaded.height,
    createdAt,
    punchCount: 0,
  };

  const docRef = await addDoc(collection(db, COLLECTION), payload);
  return { id: docRef.id, ...payload };
}

export async function listUserSavedPhotos(uid: string): Promise<SavedPhoto[]> {
  const db = requireFirestore();
  const q = query(
    collection(db, COLLECTION),
    where('ownerUid', '==', uid),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<SavedPhoto, 'id'>),
  }));
}

export async function updateSavedPhotoLabel(photoId: string, label: string): Promise<void> {
  const db = requireFirestore();
  const cleaned = sanitizeDisplayName(label);
  if (!cleaned) {
    throw new Error('Label cannot be empty.');
  }
  await updateDoc(doc(db, COLLECTION, photoId), { label: cleaned });
}

export async function incrementPhotoPunchCount(photoId: string, delta: number): Promise<void> {
  if (delta <= 0) return;
  const db = requireFirestore();
  await updateDoc(doc(db, COLLECTION, photoId), {
    punchCount: increment(delta),
  });
}

export async function deleteSavedPhoto(photo: SavedPhoto): Promise<void> {
  const db = requireFirestore();
  // Delete Firestore metadata first (Cloud Function also safeguards orphaned storage cleanup)
  await deleteDoc(doc(db, COLLECTION, photo.id));
  try {
    await deleteStorageFile(photo.storagePath);
  } catch {
    // Non-fatal if Cloud Function cleans it up asynchronously
  }
}
