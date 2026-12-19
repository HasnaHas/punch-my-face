import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  Check,
  Edit3,
  Gamepad2,
  LogOut,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  deleteSavedPhoto,
  listUserSavedPhotos,
  updateSavedPhotoLabel,
} from '../services/photoService';
import { getRecentSessions } from '../services/gameService';
import { formatDate, formatFileSize } from '../utils/validators';
import { ConfirmModal } from '../components/ConfirmModal';
import { GuestUpgradeModal } from '../components/GuestUpgradeModal';
import type { GameSession, SavedPhoto } from '../types';

export function Profile() {
  const {
    firebaseUser,
    profile,
    isGuest,
    isConfigured,
    updateDisplayName,
    logout,
    refreshProfile,
  } = useAuth();
  const navigate = useNavigate();

  const [savedPhotos, setSavedPhotos] = useState<SavedPhoto[]>([]);
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<SavedPhoto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoLabelDraft, setPhotoLabelDraft] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!firebaseUser || !isConfigured) {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    try {
      const [sessionList, photoList] = await Promise.all([
        getRecentSessions(firebaseUser.uid, 8).catch(() => []),
        firebaseUser.isAnonymous
          ? Promise.resolve([])
          : listUserSavedPhotos(firebaseUser.uid).catch(() => []),
      ]);
      setSessions(sessionList);
      setSavedPhotos(photoList);
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, isConfigured]);

  useEffect(() => {
    void loadData();
    void refreshProfile();
  }, [loadData, refreshProfile]);

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    setSavingName(true);
    try {
      await updateDisplayName(nameInput);
      setEditingName(false);
      setStatusMsg('Profile name updated!');
      window.setTimeout(() => setStatusMsg(null), 2500);
    } finally {
      setSavingName(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!photoToDelete) return;
    setDeleting(true);
    try {
      await deleteSavedPhoto(photoToDelete);
      setSavedPhotos((prev) => prev.filter((p) => p.id !== photoToDelete.id));
      setPhotoToDelete(null);
      setStatusMsg('Photo permanently deleted.');
      window.setTimeout(() => setStatusMsg(null), 2500);
    } finally {
      setDeleting(false);
    }
  };

  const handleRenamePhoto = async (photoId: string) => {
    if (!photoLabelDraft.trim()) return;
    await updateSavedPhotoLabel(photoId, photoLabelDraft);
    setSavedPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, label: photoLabelDraft.trim() } : p))
    );
    setEditingPhotoId(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {statusMsg && (
        <div className="px-4 py-2.5 rounded-2xl bg-arcade-yellow text-arcade-ink font-heading font-bold text-sm border-[3px] border-arcade-ink shadow-arcade-sm text-center">
          {statusMsg}
        </div>
      )}

      {/* Profile Header Card */}
      <section className="card-arcade p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-6">
        <div className="relative shrink-0">
          {profile?.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-[4px] border-arcade-yellow shadow-arcade"
            />
          ) : (
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-arcade-orange via-arcade-coral to-arcade-pink border-[4px] border-arcade-ink flex items-center justify-center font-display text-5xl text-arcade-cream shadow-arcade">
              {(profile?.displayName || 'G').charAt(0).toUpperCase()}
            </div>
          )}
          <span
            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full border-2 border-arcade-ink text-[10px] font-black uppercase tracking-wider whitespace-nowrap ${
              isGuest ? 'bg-arcade-orange text-arcade-ink' : 'bg-arcade-cyan text-arcade-ink'
            }`}
          >
            {isGuest ? 'Guest Account' : 'Google Account'}
          </span>
        </div>

        <div className="flex-1 text-center md:text-left space-y-3 min-w-0">
          {!editingName ? (
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <h1 className="font-display text-4xl sm:text-5xl text-arcade-yellow comic-text-shadow leading-none break-words">
                {profile?.displayName || 'Player'}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setNameInput(profile?.displayName || '');
                  setEditingName(true);
                }}
                className="btn-ghost p-2 rounded-xl"
                aria-label="Edit display name"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={60}
                className="px-3.5 py-2 rounded-xl bg-arcade-purple border-2 border-arcade-yellow text-arcade-cream font-heading font-bold focus:outline-none"
                placeholder="Display name"
              />
              <button
                type="button"
                onClick={handleSaveName}
                disabled={savingName}
                className="btn-yellow p-2.5 rounded-xl"
                aria-label="Save display name"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="btn-ghost p-2.5 rounded-xl"
                aria-label="Cancel edit"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="space-y-1 text-sm font-semibold text-arcade-cream/80">
            <p>{profile?.email || 'No email linked (temporary guest session)'}</p>
            <p className="text-xs text-arcade-cream/60">
              Member since {formatDate(profile?.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-1">
            {isGuest && (
              <button
                type="button"
                onClick={() => setUpgradeOpen(true)}
                className="btn-yellow px-4 py-2 text-xs sm:text-sm"
              >
                <UserCheck className="w-4 h-4" />
                Upgrade to Google
              </button>
            )}
            <Link to="/game" className="btn-primary px-4 py-2 text-xs sm:text-sm">
              <Gamepad2 className="w-4 h-4" />
              Play Arena
            </Link>
            <Link to="/settings" className="btn-ghost px-4 py-2 text-xs sm:text-sm">
              <Settings className="w-4 h-4" />
              Settings
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-ghost px-4 py-2 text-xs sm:text-sm text-arcade-coral"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Stats Pills */}
        <div className="grid grid-cols-2 gap-3 shrink-0 w-full md:w-auto">
          <div className="rounded-2xl bg-arcade-purple/80 border-2 border-arcade-ink p-3.5 text-center">
            <p className="font-display text-3xl text-arcade-yellow leading-none">
              {profile?.totalPunchesAllTime ?? 0}
            </p>
            <p className="text-[10px] font-black uppercase tracking-wider text-arcade-cream/65 mt-1">
              Total Punches
            </p>
          </div>
          <div className="rounded-2xl bg-arcade-purple/80 border-2 border-arcade-ink p-3.5 text-center">
            <p className="font-display text-3xl text-arcade-pink leading-none">
              {savedPhotos.length}
            </p>
            <p className="text-[10px] font-black uppercase tracking-wider text-arcade-cream/65 mt-1">
              Saved Faces
            </p>
          </div>
        </div>
      </section>

      {/* Saved Photographs Vault */}
      <section className="card-arcade p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl text-arcade-cream comic-text-shadow leading-none">
              SAVED PHOTOGRAPHS
            </h2>
            <p className="text-xs font-semibold text-arcade-cream/65 mt-1 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-arcade-cyan" />
              Private to your account — originals are never permanently altered.
            </p>
          </div>
          <Link to="/game" className="btn-yellow px-4 py-2 text-xs sm:text-sm">
            <Camera className="w-4 h-4" />
            Add / Upload Photo
          </Link>
        </div>

        {isGuest ? (
          <div className="rounded-3xl border-2 border-dashed border-arcade-yellow/60 bg-arcade-purple/60 p-8 text-center space-y-3">
            <p className="font-heading font-bold text-xl text-arcade-yellow">
              Want to save your favorite faces permanently?
            </p>
            <p className="text-sm font-semibold text-arcade-cream/80 max-w-md mx-auto">
              Guest accounts can play freely with temporary images. Link your Google account to unlock your private saved photo vault!
            </p>
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="btn-primary px-6 py-3 text-sm mx-auto"
            >
              Link Google Account
            </button>
          </div>
        ) : loadingData ? (
          <p className="text-sm font-bold text-arcade-cream/70 py-8 text-center">
            Loading your private vault…
          </p>
        ) : savedPhotos.length === 0 ? (
          <div className="rounded-3xl border-2 border-white/10 bg-arcade-purple/50 p-8 text-center space-y-2">
            <p className="font-heading font-bold text-lg">No saved photos yet</p>
            <p className="text-xs font-semibold text-arcade-cream/65">
              Head to the arena, upload a picture, and click “Save &amp; Play”.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedPhotos.map((photo) => (
              <div
                key={photo.id}
                className="rounded-3xl overflow-hidden border-[3px] border-arcade-ink bg-arcade-purple shadow-arcade-sm flex flex-col"
              >
                <div className="relative h-48 bg-black/30">
                  <img
                    src={photo.downloadURL}
                    alt={photo.label}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-arcade-ink/80 text-arcade-yellow text-[11px] font-black">
                    {photo.punchCount ?? 0} punches
                  </span>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    {editingPhotoId === photo.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={photoLabelDraft}
                          onChange={(e) => setPhotoLabelDraft(e.target.value)}
                          maxLength={40}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-arcade-violet border-2 border-arcade-yellow text-xs font-bold text-arcade-cream focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenamePhoto(photo.id)}
                          className="btn-yellow p-1.5 rounded-lg"
                          aria-label="Save photo label"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading font-bold text-base truncate">
                          {photo.label}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPhotoId(photo.id);
                            setPhotoLabelDraft(photo.label);
                          }}
                          className="text-arcade-cream/60 hover:text-arcade-yellow"
                          aria-label="Rename photo"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <p className="text-[11px] font-semibold text-arcade-cream/55 mt-0.5">
                      {formatDate(photo.createdAt)} • {formatFileSize(photo.sizeBytes)}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/game', { state: { selectedPhoto: photo } })
                      }
                      className="btn-primary flex-1 py-2 text-xs rounded-xl"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      Punch
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoToDelete(photo)}
                      className="btn-ghost px-3 py-2 text-xs rounded-xl text-arcade-coral"
                      aria-label={`Delete ${photo.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <section className="card-arcade p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl text-arcade-cream comic-text-shadow flex items-center gap-2">
            <Trophy className="w-6 h-6 text-arcade-yellow" />
            RECENT MATCHES
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-arcade-purple/75 border-2 border-arcade-ink p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-heading font-bold text-sm truncate">
                    {s.photoLabel}
                  </p>
                  <p className="text-[11px] font-semibold text-arcade-cream/60">
                    {formatDate(s.updatedAt)} • Level {s.damageLevel}
                  </p>
                </div>
                <span className="font-display text-2xl text-arcade-yellow shrink-0">
                  {s.totalPunches} <span className="text-xs font-heading">HITS</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(photoToDelete)}
        title="Delete Saved Photo?"
        description={`Are you sure you want to permanently delete "${photoToDelete?.label ?? ''}" from your private vault? This action cannot be undone.`}
        confirmLabel="Yes, Delete"
        busy={deleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setPhotoToDelete(null)}
      />

      {/* Upgrade Guest Modal */}
      <GuestUpgradeModal
        isOpen={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        onUpgraded={() => {
          void loadData();
          void refreshProfile();
        }}
      />
    </div>
  );
}
