import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  isFirebaseConfigured,
} from '../services/firebase';
import {
  ensureUserProfile,
  getDefaultSettings,
  getFriendlyAuthError,
  handleGoogleRedirectResult,
  linkGuestToGoogle,
  loginAsGuest,
  loginWithGoogle,
  logoutUser,
  updateUserProfileDetails,
} from '../services/authService';
import {
  loadUserSettings,
  saveUserSettings,
} from '../services/gameService';
import type { UserProfile, UserSettings } from '../types';

const LOCAL_SETTINGS_KEY = 'pmf_audio_settings_v1';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  settings: UserSettings;
  loading: boolean;
  isConfigured: boolean;
  isGuest: boolean;
  isLocalDemo: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInGuest: () => Promise<boolean>;
  signInGoogle: () => Promise<boolean>;
  enterLocalDemo: () => void;
  upgradeGuestWithGoogle: () => Promise<{ success: boolean; linked?: boolean; migrated?: boolean }>;
  updateDisplayName: (displayName: string) => Promise<void>;
  updateSettings: (partial: Partial<Omit<UserSettings, 'uid' | 'updatedAt'>>) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedSettings(): Partial<UserSettings> {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<UserSettings>;
  } catch {
    return {};
  }
}

function writeCachedSettings(s: UserSettings): void {
  try {
    localStorage.setItem(
      LOCAL_SETTINGS_KEY,
      JSON.stringify({
        muted: s.muted,
        voiceEnabled: s.voiceEnabled,
        voiceGender: s.voiceGender,
        voiceSource: s.voiceSource,
        selectedCustomVoiceId: s.selectedCustomVoiceId,
        selectedCommunityVoiceId: s.selectedCommunityVoiceId,
        voiceVolume: s.voiceVolume,
        sfxVolume: s.sfxVolume,
        notificationsEnabled: s.notificationsEnabled,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...getDefaultSettings('local'),
    ...readCachedSettings(),
  }));
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [isLocalDemo, setIsLocalDemo] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    // Check redirect result first (mobile / popup-blocked Google auth)
    handleGoogleRedirectResult().catch((err) => {
      setAuthError(getFriendlyAuthError(err));
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const [loadedProfile, loadedSettings] = await Promise.all([
          ensureUserProfile(user),
          loadUserSettings(user.uid),
        ]);
        setProfile(loadedProfile);
        setSettings(loadedSettings);
        writeCachedSettings(loadedSettings);
      } catch (err) {
        setAuthError(getFriendlyAuthError(err));
        // Still set a minimal auth-backed profile so navigation doesn't break on transient offline
        setProfile({
          uid: user.uid,
          displayName: user.isAnonymous
            ? 'Arcade Guest'
            : user.displayName || user.email?.split('@')[0] || 'Boxer',
          email: user.email,
          photoURL: user.photoURL,
          accountType: user.isAnonymous ? 'guest' : 'google',
          createdAt: user.metadata.creationTime || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const signInGuest = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    if (!isFirebaseConfigured) {
      setAuthError('Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env.');
      return false;
    }
    try {
      const p = await loginAsGuest();
      setProfile(p);
      return true;
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
      return false;
    }
  }, []);

  const signInGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    if (!isFirebaseConfigured) {
      setAuthError('Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env.');
      return false;
    }
    try {
      const p = await loginWithGoogle();
      if (p) setProfile(p);
      return true;
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
      return false;
    }
  }, []);

  const upgradeGuestWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!isFirebaseConfigured) {
      setAuthError('Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env.');
      return { success: false };
    }
    try {
      const result = await linkGuestToGoogle();
      setProfile(result.profile);
      setFirebaseUser(auth?.currentUser ?? null);
      return { success: true, linked: result.linked, migrated: result.migrated };
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
      return { success: false };
    }
  }, []);

  const updateDisplayName = useCallback(
    async (displayName: string) => {
      if (!firebaseUser) return;
      const updated = await updateUserProfileDetails(firebaseUser.uid, displayName);
      setProfile(updated);
    },
    [firebaseUser]
  );

  const updateSettings = useCallback(
    async (partial: Partial<Omit<UserSettings, 'uid' | 'updatedAt'>>) => {
      setSettings((prev) => {
        const next: UserSettings = {
          ...prev,
          ...partial,
          uid: firebaseUser?.uid || prev.uid,
          updatedAt: new Date().toISOString(),
        };
        writeCachedSettings(next);

        if (firebaseUser && isFirebaseConfigured) {
          saveUserSettings(next).catch(() => {
            // Silently ignore transient write error; cached locally
          });
        }
        return next;
      });
    },
    [firebaseUser]
  );

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser || !isFirebaseConfigured) return;
    try {
      const p = await ensureUserProfile(firebaseUser);
      setProfile(p);
    } catch {
      // Ignore refresh error
    }
  }, [firebaseUser]);

  const enterLocalDemo = useCallback(() => {
    setAuthError(null);
    setIsLocalDemo(true);
    setProfile({
      uid: 'local-demo',
      displayName: 'Local Boxer',
      email: null,
      photoURL: null,
      accountType: 'guest',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    setIsLocalDemo(false);
    if (isFirebaseConfigured && auth) {
      await logoutUser();
    }
    setFirebaseUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        settings,
        loading,
        isConfigured: isFirebaseConfigured,
        isGuest: Boolean(firebaseUser?.isAnonymous) || isLocalDemo,
        isLocalDemo,
        authError,
        clearAuthError,
        signInGuest,
        signInGoogle,
        enterLocalDemo,
        upgradeGuestWithGoogle,
        updateDisplayName,
        updateSettings,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
