import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { isFirebaseConfigured, requireFirestore, requireStorage } from './firebase';
import type { CustomVoice, ValidationResult } from '../types';
import { sanitizeDisplayName, sanitizeFileName } from '../utils/validators';

const VOICES_COLLECTION = 'customVoices';
const LOCAL_VOICES_KEY = 'pmf_local_custom_voices_v1';
const MAX_VOICE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.webm', '.m4a', '.aac'];
const ALLOWED_AUDIO_MIMES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/m4a',
  'audio/aac',
];

export function validateAudioFile(file: File): ValidationResult {
  const lower = file.name.toLowerCase();
  const hasExt = ALLOWED_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasMime = ALLOWED_AUDIO_MIMES.includes(file.type);

  if (!hasExt && !hasMime) {
    return {
      valid: false,
      error: 'Unsupported audio format. Please upload MP3, WAV, OGG, WEBM, or M4A.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Audio file appears to be empty.' };
  }
  if (file.size > MAX_VOICE_SIZE_BYTES) {
    return { valid: false, error: 'Audio file is too large. Maximum allowed size is 5 MB.' };
  }
  return { valid: true };
}

function readLocalVoices(): CustomVoice[] {
  try {
    const raw = localStorage.getItem(LOCAL_VOICES_KEY);
    return raw ? (JSON.parse(raw) as CustomVoice[]) : [];
  } catch {
    return [];
  }
}

function writeLocalVoices(voices: CustomVoice[]): void {
  try {
    localStorage.setItem(LOCAL_VOICES_KEY, JSON.stringify(voices));
  } catch {
    // Ignore storage quota errors
  }
}

export async function uploadCustomVoice(
  uid: string,
  ownerName: string,
  file: File,
  voiceName?: string,
  onProgress?: (pct: number) => void
): Promise<CustomVoice> {
  const check = validateAudioFile(file);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid audio file.');
  }

  const cleanName =
    sanitizeDisplayName(voiceName || file.name.replace(/\.[^.]+$/, '')) || 'My Custom Voice';
  const now = new Date().toISOString();

  // Local Mode fallback when Firebase .env is not configured yet
  if (!isFirebaseConfigured) {
    const localUrl = URL.createObjectURL(file);
    const localVoice: CustomVoice = {
      id: `local-voice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownerUid: uid,
      ownerName,
      name: cleanName,
      fileName: sanitizeFileName(file.name),
      mimeType: file.type || 'audio/mpeg',
      sizeBytes: file.size,
      storagePath: '',
      downloadURL: localUrl,
      isShared: false,
      reportCount: 0,
      reportedBy: [],
      createdAt: now,
      updatedAt: now,
    };
    const existing = readLocalVoices();
    writeLocalVoices([localVoice, ...existing]);
    onProgress?.(100);
    return localVoice;
  }

  const storage = requireStorage();
  const db = requireFirestore();
  const safeName = sanitizeFileName(file.name);
  const storagePath = `users/${uid}/voices/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;
  const storageRef = ref(storage, storagePath);

  const downloadURL = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'audio/mpeg',
      customMetadata: { ownerUid: uid, originalName: safeName },
    });

    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(new Error(err.message || 'Voice upload failed.')),
      async () => {
        try {
          resolve(await getDownloadURL(task.snapshot.ref));
        } catch (err) {
          reject(err);
        }
      }
    );
  });

  const payload = {
    ownerUid: uid,
    ownerName: sanitizeDisplayName(ownerName) || 'Boxer',
    name: cleanName,
    fileName: safeName,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    storagePath,
    downloadURL,
    isShared: false,
    reportCount: 0,
    reportedBy: [] as string[],
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await addDoc(collection(db, VOICES_COLLECTION), payload);
  return { id: docRef.id, ...payload };
}

export async function listUserCustomVoices(uid: string): Promise<CustomVoice[]> {
  if (!isFirebaseConfigured) {
    return readLocalVoices().filter((v) => v.ownerUid === uid);
  }
  const db = requireFirestore();
  const q = query(
    collection(db, VOICES_COLLECTION),
    where('ownerUid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<CustomVoice, 'id'>),
  }));
}

export async function listCommunityVoices(): Promise<CustomVoice[]> {
  if (!isFirebaseConfigured) {
    return readLocalVoices().filter((v) => v.isShared && v.reportCount < 3);
  }
  const db = requireFirestore();
  const q = query(
    collection(db, VOICES_COLLECTION),
    where('isShared', '==', true),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<CustomVoice, 'id'>) }))
    .filter((v) => (v.reportCount ?? 0) < 3);
}

export async function toggleShareCustomVoice(voiceId: string, isShared: boolean): Promise<void> {
  if (!isFirebaseConfigured) {
    const next = readLocalVoices().map((v) =>
      v.id === voiceId ? { ...v, isShared, updatedAt: new Date().toISOString() } : v
    );
    writeLocalVoices(next);
    return;
  }
  const db = requireFirestore();
  await updateDoc(doc(db, VOICES_COLLECTION, voiceId), {
    isShared,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteCustomVoice(voice: CustomVoice): Promise<void> {
  if (!isFirebaseConfigured) {
    if (voice.downloadURL.startsWith('blob:')) {
      URL.revokeObjectURL(voice.downloadURL);
    }
    writeLocalVoices(readLocalVoices().filter((v) => v.id !== voice.id));
    return;
  }
  const db = requireFirestore();
  await deleteDoc(doc(db, VOICES_COLLECTION, voice.id));
  if (voice.storagePath) {
    try {
      const storage = requireStorage();
      await deleteObject(ref(storage, voice.storagePath));
    } catch {
      // Ignore if already deleted
    }
  }
}

export async function reportCommunityVoice(voiceId: string, reporterUid: string): Promise<void> {
  if (!isFirebaseConfigured) {
    const next = readLocalVoices().map((v) => {
      if (v.id !== voiceId) return v;
      if (v.reportedBy.includes(reporterUid)) return v;
      return {
        ...v,
        reportCount: v.reportCount + 1,
        reportedBy: [...v.reportedBy, reporterUid],
      };
    });
    writeLocalVoices(next);
    return;
  }
  const db = requireFirestore();
  await updateDoc(doc(db, VOICES_COLLECTION, voiceId), {
    reportCount: increment(1),
    reportedBy: arrayUnion(reporterUid),
    updatedAt: new Date().toISOString(),
  });
}
