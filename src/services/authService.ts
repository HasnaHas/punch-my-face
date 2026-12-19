import {
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  linkWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  functions,
  googleProvider,
  requireFirebaseAuth,
  requireFirestore,
} from './firebase';
import type { UserProfile, UserSettings } from '../types';
import { sanitizeDisplayName } from '../utils/validators';

export function isAnonymousUser(user: User | null): boolean {
  return Boolean(user?.isAnonymous);
}

export function getDefaultSettings(uid: string): UserSettings {
  return {
    uid,
    muted: false,
    voiceEnabled: true,
    voiceGender: 'male',
    voiceSource: 'builtin',
    selectedCustomVoiceId: null,
    selectedCommunityVoiceId: null,
    voiceVolume: 0.9,
    sfxVolume: 0.85,
    notificationsEnabled: true,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Ensures `users/{uid}` and `userSettings/{uid}` exist in Firestore.
 * Preserves existing values when a user signs back in.
 */
export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const db = requireFirestore();
  const userRef = doc(db, 'users', user.uid);
  const existingSnap = await getDoc(userRef);
  const now = new Date().toISOString();

  const accountType = user.isAnonymous ? 'guest' : 'google';
  const fallbackName = user.isAnonymous
    ? 'Arcade Guest'
    : user.displayName || user.email?.split('@')[0] || 'Boxer';

  let profile: UserProfile;

  if (existingSnap.exists()) {
    const existing = existingSnap.data() as UserProfile;
    profile = {
      ...existing,
      uid: user.uid,
      accountType,
      email: user.email ?? existing.email ?? null,
      photoURL: user.photoURL ?? existing.photoURL ?? null,
      displayName: user.displayName || existing.displayName || fallbackName,
      updatedAt: now,
    };

    await updateDoc(userRef, {
      accountType: profile.accountType,
      email: profile.email,
      photoURL: profile.photoURL,
      displayName: profile.displayName,
      updatedAt: now,
    });
  } else {
    profile = {
      uid: user.uid,
      displayName: fallbackName,
      email: user.email ?? null,
      photoURL: user.photoURL ?? null,
      accountType,
      createdAt: now,
      updatedAt: now,
      totalPunchesAllTime: 0,
      totalSessions: 0,
    };
    await setDoc(userRef, profile);
  }

  // Ensure default user settings document exists
  const settingsRef = doc(db, 'userSettings', user.uid);
  const settingsSnap = await getDoc(settingsRef);
  if (!settingsSnap.exists()) {
    await setDoc(settingsRef, getDefaultSettings(user.uid));
  }

  return profile;
}

export async function loginAsGuest(): Promise<UserProfile> {
  const auth = requireFirebaseAuth();
  const cred = await signInAnonymously(auth);
  return ensureUserProfile(cred.user);
}

export async function loginWithGoogle(): Promise<UserProfile | null> {
  const auth = requireFirebaseAuth();
  if (!googleProvider) {
    throw new Error('Google auth provider is not initialized.');
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return ensureUserProfile(cred.user);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function handleGoogleRedirectResult(): Promise<UserProfile | null> {
  const auth = requireFirebaseAuth();
  const result = await getRedirectResult(auth);
  if (result?.user) {
    return ensureUserProfile(result.user);
  }
  return null;
}

/**
 * Link an anonymous guest account to Google so their UID & game data are preserved.
 * If the Google account already exists, signs into it and attempts to migrate guest sessions
 * via the `migrateGuestData` Cloud Function.
 */
export async function linkGuestToGoogle(): Promise<{
  profile: UserProfile;
  linked: boolean;
  migrated?: boolean;
}> {
  const auth = requireFirebaseAuth();
  if (!googleProvider) {
    throw new Error('Google auth provider is not initialized.');
  }

  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.isAnonymous) {
    const profile = await loginWithGoogle();
    if (!profile) {
      throw new Error('Redirecting to Google sign-in…');
    }
    return { profile, linked: false };
  }

  const guestUid = currentUser.uid;

  try {
    const linkedResult = await linkWithPopup(currentUser, googleProvider);
    const profile = await ensureUserProfile(linkedResult.user);
    return { profile, linked: true };
  } catch (err: unknown) {
    const fbErr = err as { code?: string };
    if (fbErr.code === 'auth/credential-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(err as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]);
      if (!credential) {
        throw new Error('This Google account is already linked. Please sign in with Google directly.');
      }

      const signedIn = await signInWithCredential(auth, credential);
      const profile = await ensureUserProfile(signedIn.user);

      let migrated = false;
      if (functions) {
        try {
          const migrateFn = httpsCallable<{ previousGuestUid: string }, { migratedSessions: number }>(
            functions,
            'migrateGuestData'
          );
          await migrateFn({ previousGuestUid: guestUid });
          migrated = true;
        } catch {
          // Non-fatal if Cloud Function isn't deployed yet
        }
      }

      return { profile, linked: false, migrated };
    }

    throw err;
  }
}

export async function updateUserProfileDetails(
  uid: string,
  displayName: string
): Promise<UserProfile> {
  const auth = requireFirebaseAuth();
  const db = requireFirestore();
  const cleaned = sanitizeDisplayName(displayName);

  if (!cleaned) {
    throw new Error('Display name cannot be empty.');
  }

  if (auth.currentUser && auth.currentUser.uid === uid) {
    await updateProfile(auth.currentUser, { displayName: cleaned });
  }

  const now = new Date().toISOString();
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, { displayName: cleaned, updatedAt: now });

  const updated = await getDoc(ref);
  return updated.data() as UserProfile;
}

export async function logoutUser(): Promise<void> {
  const auth = requireFirebaseAuth();
  await signOut(auth);
}

export function getFriendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is disabled in Firebase Console. Enable Google & Anonymous auth under Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console. Add it under Authentication → Settings → Authorized domains.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API key. Double-check your VITE_FIREBASE_API_KEY in .env.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}
