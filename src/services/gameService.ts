import {
  collection,
  addDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  increment,
} from 'firebase/firestore';
import { requireFirestore, isFirebaseConfigured } from './firebase';
import type { DamageLevelNumber, GameSession, UserSettings } from '../types';
import { getDefaultSettings } from './authService';

const SESSIONS_COLLECTION = 'gameSessions';
const SETTINGS_COLLECTION = 'userSettings';

export async function createGameSession(
  ownerUid: string,
  photoId: string | null,
  photoLabel: string
): Promise<GameSession> {
  const db = requireFirestore();
  const now = new Date().toISOString();
  const payload = {
    ownerUid,
    photoId,
    photoLabel: photoLabel.slice(0, 80),
    totalPunches: 0,
    damageLevel: 0 as DamageLevelNumber,
    finisherTriggered: false,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await addDoc(collection(db, SESSIONS_COLLECTION), payload);

  // Increment user total sessions count (best-effort)
  try {
    await updateDoc(doc(db, 'users', ownerUid), {
      totalSessions: increment(1),
      updatedAt: now,
    });
  } catch {
    // Ignore if user doc not yet synced
  }

  return { id: docRef.id, ...payload };
}

export async function updateGameSession(
  sessionId: string,
  ownerUid: string,
  totalPunches: number,
  damageLevel: DamageLevelNumber,
  finisherTriggered: boolean,
  punchDelta: number
): Promise<void> {
  const db = requireFirestore();
  const now = new Date().toISOString();
  await updateDoc(doc(db, SESSIONS_COLLECTION, sessionId), {
    totalPunches,
    damageLevel,
    finisherTriggered,
    updatedAt: now,
  });

  if (punchDelta > 0) {
    try {
      await updateDoc(doc(db, 'users', ownerUid), {
        totalPunchesAllTime: increment(punchDelta),
        updatedAt: now,
      });
    } catch {
      // Non-fatal stats update
    }
  }
}

export async function getRecentSessions(ownerUid: string, max = 10): Promise<GameSession[]> {
  const db = requireFirestore();
  const q = query(
    collection(db, SESSIONS_COLLECTION),
    where('ownerUid', '==', ownerUid),
    orderBy('updatedAt', 'desc'),
    limit(max)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<GameSession, 'id'>),
  }));
}

export async function loadUserSettings(uid: string): Promise<UserSettings> {
  if (!isFirebaseConfigured) {
    return getDefaultSettings(uid);
  }
  const db = requireFirestore();
  const ref = doc(db, SETTINGS_COLLECTION, uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return {
      ...getDefaultSettings(uid),
      ...(snap.data() as Partial<UserSettings>),
      uid,
    };
  }
  const defaults = getDefaultSettings(uid);
  await setDoc(ref, defaults);
  return defaults;
}

export async function saveUserSettings(settings: UserSettings): Promise<void> {
  if (!isFirebaseConfigured) return;
  const db = requireFirestore();
  const clamped: UserSettings = {
    uid: settings.uid,
    muted: Boolean(settings.muted),
    voiceEnabled: Boolean(settings.voiceEnabled),
    voiceGender: settings.voiceGender === 'female' ? 'female' : 'male',
    voiceSource:
      settings.voiceSource === 'custom' || settings.voiceSource === 'community'
        ? settings.voiceSource
        : 'builtin',
    selectedCustomVoiceId: settings.selectedCustomVoiceId || null,
    selectedCommunityVoiceId: settings.selectedCommunityVoiceId || null,
    voiceVolume: Math.min(1, Math.max(0, Number(settings.voiceVolume) || 0)),
    sfxVolume: Math.min(1, Math.max(0, Number(settings.sfxVolume) || 0)),
    notificationsEnabled: Boolean(settings.notificationsEnabled),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, SETTINGS_COLLECTION, settings.uid), clamped, { merge: true });
}
