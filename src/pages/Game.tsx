import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  RotateCcw,
  ImagePlus,
  BookmarkPlus,
  Trophy,
  Camera,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { usePunchGame } from '../hooks/usePunchGame';
import { BoxingGloves } from '../components/BoxingGloves';
import { FaceDisplay } from '../components/FaceDisplay';
import { PunchCounter } from '../components/PunchCounter';
import { FunnyPopup } from '../components/FunnyPopup';
import { AudioControls } from '../components/AudioControls';
import { ImageUploader } from '../components/ImageUploader';
import { GuestUpgradeModal } from '../components/GuestUpgradeModal';
import { listUserSavedPhotos, savePhotoForUser } from '../services/photoService';
import { listCommunityVoices, listUserCustomVoices } from '../services/voiceService';
import type { ActiveFaceImage, SavedPhoto } from '../types';

export function Game() {
  const { firebaseUser, isGuest, settings, updateSettings, isConfigured } = useAuth();
  const location = useLocation();

  const [savedPhotos, setSavedPhotos] = useState<SavedPhoto[]>([]);
  const [activeFace, setActiveFace] = useState<ActiveFaceImage | null>(null);
  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [savingCurrent, setSavingCurrent] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeCustomVoiceUrl, setActiveCustomVoiceUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const resolveVoice = async () => {
      if (settings.voiceSource === 'custom' && settings.selectedCustomVoiceId) {
        const uid = firebaseUser?.uid || 'local-demo';
        const list = await listUserCustomVoices(uid).catch(() => []);
        const found = list.find((v) => v.id === settings.selectedCustomVoiceId);
        if (!cancelled) setActiveCustomVoiceUrl(found?.downloadURL ?? null);
      } else if (settings.voiceSource === 'community' && settings.selectedCommunityVoiceId) {
        const list = await listCommunityVoices().catch(() => []);
        const found = list.find((v) => v.id === settings.selectedCommunityVoiceId);
        if (!cancelled) setActiveCustomVoiceUrl(found?.downloadURL ?? null);
      } else {
        if (!cancelled) setActiveCustomVoiceUrl(null);
      }
    };
    void resolveVoice();
    return () => {
      cancelled = true;
    };
  }, [
    firebaseUser?.uid,
    settings.selectedCommunityVoiceId,
    settings.selectedCustomVoiceId,
    settings.voiceSource,
  ]);

  const game = usePunchGame({
    ownerUid: firebaseUser?.uid ?? null,
    activeFace,
    settings,
    onUpdateSettings: (partial) => void updateSettings(partial),
    activeCustomVoiceUrl,
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 2800);
  };

  // Load saved photos for registered users
  const loadSaved = useCallback(async () => {
    if (!firebaseUser || firebaseUser.isAnonymous || !isConfigured) {
      setSavedPhotos([]);
      return;
    }
    try {
      const photos = await listUserSavedPhotos(firebaseUser.uid);
      setSavedPhotos(photos);
    } catch {
      // Non-fatal
    }
  }, [firebaseUser, isConfigured]);

  useEffect(() => {
    void loadSaved();
  }, [loadSaved]);

  // Support selecting a saved photo directly from Profile page navigation state
  useEffect(() => {
    const preselected = (location.state as { selectedPhoto?: SavedPhoto } | null)?.selectedPhoto;
    if (preselected) {
      setActiveFace({
        id: preselected.id,
        url: preselected.downloadURL,
        label: preselected.label,
        isSaved: true,
        isLocalPreview: false,
        width: preselected.width,
        height: preselected.height,
      });
    }
  }, [location.state]);

  const handleSelectFace = (face: ActiveFaceImage) => {
    if (activeFace?.url && activeFace.url.startsWith('blob:') && activeFace.url !== face.url) {
      URL.revokeObjectURL(activeFace.url);
    }
    const hadPrevious = Boolean(activeFace);
    setActiveFace(face);
    if (hadPrevious) {
      game.announceNewPhoto();
    } else {
      game.restartGame(true);
    }
  };

  const handleSaveActiveFace = async () => {
    if (!activeFace) return;
    if (isGuest) {
      setUpgradeOpen(true);
      return;
    }
    if (activeFace.isSaved) {
      showToast('This photo is already saved in your vault!');
      return;
    }
    if (!activeFace.file || !firebaseUser) {
      showToast('Re-upload the photo to save it permanently.');
      return;
    }

    setSavingCurrent(true);
    try {
      const saved = await savePhotoForUser(firebaseUser.uid, activeFace.file, activeFace.label);
      setSavedPhotos((prev) => [saved, ...prev]);
      setActiveFace({
        id: saved.id,
        url: saved.downloadURL,
        label: saved.label,
        isSaved: true,
        isLocalPreview: false,
        width: saved.width,
        height: saved.height,
      });
      showToast('Saved privately to your profile!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save photo.');
    } finally {
      setSavingCurrent(false);
    }
  };

  return (
    <div className="relative max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Non-blocking funny reaction popups */}
      <FunnyPopup notifications={game.notifications} />

      {/* Subtle status toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl bg-arcade-yellow text-arcade-ink font-heading font-bold text-sm border-[3px] border-arcade-ink shadow-arcade flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top HUD: Counter & Damage Level Meter */}
      <PunchCounter
        punchCount={game.punchCount}
        levelInfo={game.levelInfo}
        intensityPercent={game.intensityPercent}
      />

      {/* Level 5 Special Finishing Banner */}
      <AnimatePresence>
        {game.finisherBanner && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: -10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0 }}
            className="max-w-2xl mx-auto p-4 rounded-3xl border-[3px] border-arcade-ink bg-gradient-to-r from-arcade-yellow via-arcade-orange to-arcade-pink text-arcade-ink shadow-arcade flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="w-11 h-11 rounded-2xl bg-arcade-cream border-2 border-arcade-ink flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6 text-arcade-coral" />
              </div>
              <div>
                <p className="font-display text-2xl leading-none tracking-wide">
                  MAX K.O. FINISHER!
                </p>
                <p className="font-heading font-bold text-xs sm:text-sm">
                  {game.finisherBanner}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => game.restartGame(false)}
              className="btn-secondary px-4 py-2 text-xs rounded-xl shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Fresh Face
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN BOXING ARENA */}
      <section className="relative flex flex-col items-center justify-center min-h-[380px] sm:min-h-[450px] py-4 sm:py-6">
        {/* Arena Concentric Glow Rings */}
        <div
          className="pointer-events-none absolute w-[280px] h-[280px] sm:w-[440px] sm:h-[440px] rounded-full border-2 border-white/10 bg-purple-600/20 animate-ring-pulse"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute w-[200px] h-[200px] sm:w-[310px] sm:h-[310px] rounded-full border-2 border-arcade-pink/25 bg-fuchsia-600/15"
          aria-hidden="true"
        />

        {activeFace ? (
          <div className="relative flex items-center justify-center w-full max-w-[330px] sm:max-w-[400px] md:max-w-[460px]">
            {/* Huge Animated Left & Right Gloves framing the uploaded face */}
            <BoxingGloves
              activePunch={game.activePunch}
              nextGlove={game.nextGlove}
            />

            {/* Centered Face Display with progressive cartoon damage layers */}
            <FaceDisplay
              face={activeFace}
              damageLevel={game.damageLevel}
              faceShakeKey={game.faceShakeKey}
              lastImpact={game.activePunch}
              impacts={game.impacts}
              onPunch={(x, y) => {
                void game.audio.unlockAudio();
                game.triggerPunch(x, y);
              }}
            />
          </div>
        ) : (
          /* Empty State: Invite user to upload or capture photo */
          <div className="relative z-10 card-arcade max-w-md w-full p-7 sm:p-9 text-center space-y-5">
            <div className="relative flex items-center justify-center gap-3">
              <img
                src="/assets/gloves/left-glove.svg"
                alt=""
                className="w-20 sm:w-24 h-auto animate-float-slow"
                draggable={false}
              />
              <img
                src="/assets/gloves/right-glove.svg"
                alt=""
                className="w-20 sm:w-24 h-auto animate-float-slow"
                style={{ animationDelay: '0.5s' }}
                draggable={false}
              />
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display text-4xl sm:text-5xl tracking-wide text-arcade-yellow comic-text-shadow leading-none">
                UPLOAD A FACE!
              </h1>
              <p className="text-sm font-semibold text-arcade-cream/80">
                Drop a photo from your gallery, snap a selfie, or pick one from your private vault to start the comedy boxing match!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => setUploaderOpen(true)}
                className="btn-primary py-3.5 px-6 text-base flex-1"
              >
                <Camera className="w-5 h-5" />
                Upload / Camera
              </button>
            </div>

            {savedPhotos.length > 0 && (
              <div className="pt-3 border-t-2 border-white/10 space-y-2.5">
                <p className="text-[11px] font-black uppercase tracking-widest text-arcade-cream/65">
                  Or quick-pick a saved face
                </p>
                <div className="flex justify-center gap-2 overflow-x-auto pb-1">
                  {savedPhotos.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        handleSelectFace({
                          id: p.id,
                          url: p.downloadURL,
                          label: p.label,
                          isSaved: true,
                          isLocalPreview: false,
                          width: p.width,
                          height: p.height,
                        })
                      }
                      className="w-14 h-14 rounded-2xl overflow-hidden border-[3px] border-arcade-ink hover:scale-105 transition shrink-0 shadow-arcade-sm"
                      title={p.label}
                    >
                      <img src={p.downloadURL} alt={p.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active face label + last spoken reaction line */}
        {activeFace && (
          <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-heading font-bold">
            <span className="px-3 py-1 rounded-full bg-arcade-violet/90 border-2 border-arcade-ink text-arcade-cream">
              Target: <span className="text-arcade-yellow">{activeFace.label}</span>
            </span>
            {game.audio.lastSpokenText && !settings.muted && settings.voiceEnabled && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-arcade-pink/90 border-2 border-arcade-ink text-arcade-cream">
                <Sparkles className="w-3 h-3" />“{game.audio.lastSpokenText}”
              </span>
            )}
          </div>
        )}
      </section>

      {/* GAME ACTION CONTROLS */}
      <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => game.restartGame(false)}
          disabled={!activeFace || game.punchCount === 0}
          className="btn-yellow px-5 py-3 text-sm sm:text-base"
        >
          <RotateCcw className="w-4 h-4" />
          Restart
        </button>

        <button
          type="button"
          onClick={() => setUploaderOpen(true)}
          className="btn-primary px-5 py-3 text-sm sm:text-base"
        >
          <ImagePlus className="w-4 h-4" />
          {activeFace ? 'Change Photo' : 'Upload Photo'}
        </button>

        {activeFace && !activeFace.isSaved && (
          <button
            type="button"
            onClick={handleSaveActiveFace}
            disabled={savingCurrent}
            className="btn-secondary px-4 py-3 text-sm"
          >
            <BookmarkPlus className="w-4 h-4" />
            {savingCurrent ? 'Saving…' : isGuest ? 'Sign Up to Save' : 'Save Photo'}
          </button>
        )}
      </div>

      {/* AUDIO CONTROLS (Strictly Voice & Punch SFX — No Music) */}
      <div className="max-w-2xl mx-auto">
        <AudioControls
          settings={settings}
          audioUnlocked={game.audio.audioUnlocked}
          onUnlock={() => void game.audio.unlockAudio()}
          onToggleMute={game.audio.toggleMute}
          onChange={(partial) => void updateSettings(partial)}
          compact
        />
      </div>

      {/* Image Uploader Dialog */}
      <ImageUploader
        isOpen={uploaderOpen}
        onClose={() => setUploaderOpen(false)}
        onSelectFace={handleSelectFace}
        savedPhotos={savedPhotos}
        uid={firebaseUser?.uid ?? null}
        isGuest={isGuest}
        onRequestUpgrade={() => {
          setUploaderOpen(false);
          setUpgradeOpen(true);
        }}
        onPhotoSaved={(photo) => {
          setSavedPhotos((prev) => [photo, ...prev]);
          showToast('Photo saved privately!');
        }}
      />

      {/* Guest Upgrade Prompt */}
      <GuestUpgradeModal
        isOpen={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        onUpgraded={() => {
          void loadSaved();
          showToast('Account linked! You can now save photos permanently.');
        }}
      />
    </div>
  );
}
