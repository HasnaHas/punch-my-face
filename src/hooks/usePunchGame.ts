import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveFaceImage,
  DamageLevelNumber,
  FunnyNotification,
  GloveSide,
  PunchImpact,
  PunchStyle,
  UserSettings,
} from '../types';
import {
  DAMAGE_LEVELS,
  getDamageLevel,
  getDamageLevelInfo,
  getIntensityPercent,
} from '../utils/punchLevels';
import {
  FINAL_FINISH_MESSAGES,
  FUNNY_POPUPS_BY_LEVEL,
  getVoiceCategoryForLevel,
} from '../utils/voiceMessages';
import { useAudio } from './useAudio';
import {
  createGameSession,
  updateGameSession,
} from '../services/gameService';
import { incrementPhotoPunchCount } from '../services/photoService';
import { isFirebaseConfigured } from '../services/firebase';

const INPUT_COOLDOWN_MS = 185;
const SYNC_DEBOUNCE_MS = 1600;
const TONE_CYCLE: FunnyNotification['tone'][] = [
  'coral',
  'pink',
  'orange',
  'yellow',
  'purple',
];

interface UsePunchGameOptions {
  ownerUid: string | null;
  activeFace: ActiveFaceImage | null;
  settings: UserSettings;
  onUpdateSettings?: (partial: Partial<Omit<UserSettings, 'uid' | 'updatedAt'>>) => void;
  activeCustomVoiceUrl?: string | null;
}

export function usePunchGame({
  ownerUid,
  activeFace,
  settings,
  onUpdateSettings,
  activeCustomVoiceUrl,
}: UsePunchGameOptions) {
  const [punchCount, setPunchCount] = useState(0);
  const [nextGlove, setNextGlove] = useState<GloveSide>('left');
  const [activePunch, setActivePunch] = useState<PunchImpact | null>(null);
  const [impacts, setImpacts] = useState<PunchImpact[]>([]);
  const [notifications, setNotifications] = useState<FunnyNotification[]>([]);
  const [faceShakeKey, setFaceShakeKey] = useState(0);
  const [finisherBanner, setFinisherBanner] = useState<string | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const lastSyncedCountRef = useRef(0);
  const syncTimerRef = useRef<number | null>(null);
  const lastPunchAtRef = useRef(0);
  const lastPopupMsgRef = useRef<string>('');
  const finisherTriggeredRef = useRef(false);

  const audio = useAudio({ settings, onUpdateSettings, activeCustomVoiceUrl });

  const damageLevel: DamageLevelNumber = getDamageLevel(punchCount);
  const levelInfo = getDamageLevelInfo(punchCount);
  const intensityPercent = getIntensityPercent(punchCount);

  const flushSessionSync = useCallback(
    async (countToSync: number, levelToSync: DamageLevelNumber, isFinisher: boolean) => {
      if (!isFirebaseConfigured || !ownerUid || countToSync <= lastSyncedCountRef.current) {
        return;
      }

      const delta = countToSync - lastSyncedCountRef.current;

      try {
        if (!sessionIdRef.current) {
          const created = await createGameSession(
            ownerUid,
            activeFace?.isSaved ? activeFace.id : null,
            activeFace?.label || 'Uploaded Face'
          );
          sessionIdRef.current = created.id;
        }

        await updateGameSession(
          sessionIdRef.current,
          ownerUid,
          countToSync,
          levelToSync,
          isFinisher,
          delta
        );

        if (activeFace?.isSaved && activeFace.id) {
          await incrementPhotoPunchCount(activeFace.id, delta);
        }

        lastSyncedCountRef.current = countToSync;
      } catch {
        // Non-fatal: keep gameplay completely smooth even if network drops
      }
    },
    [activeFace, ownerUid]
  );

  const scheduleSessionSync = useCallback(
    (count: number, level: DamageLevelNumber, isFinisher: boolean) => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(() => {
        void flushSessionSync(count, level, isFinisher);
      }, SYNC_DEBOUNCE_MS);
    },
    [flushSessionSync]
  );

  const pushFunnyNotification = useCallback(
    (message: string, level: DamageLevelNumber, tone?: FunnyNotification['tone']) => {
      if (!settings.notificationsEnabled) return;
      const chosenTone = tone ?? TONE_CYCLE[Math.floor(Math.random() * TONE_CYCLE.length)];
      const note: FunnyNotification = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        message,
        level,
        tone: chosenTone,
        timestamp: Date.now(),
      };
      setNotifications((prev) => [...prev.slice(-2), note]);

      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== note.id));
      }, 2400);
    },
    [settings.notificationsEnabled]
  );

  const triggerPunch = useCallback(
    (xPercent: number, yPercent: number) => {
      if (!activeFace) return;

      const now = Date.now();
      if (now - lastPunchAtRef.current < INPUT_COOLDOWN_MS) {
        return; // Prevent rapid input from breaking animations
      }
      lastPunchAtRef.current = now;

      const nextCount = punchCount + 1;
      const nextLevel = getDamageLevel(nextCount);
      const nextInfo = DAMAGE_LEVELS[nextLevel];

      const side: GloveSide = nextGlove;
      const isFinisher = nextCount === 21 || (nextCount > 21 && (nextCount - 21) % 10 === 0);

      let style: PunchStyle;
      if (isFinisher) {
        style = 'finisher';
      } else if (nextCount % 3 === 0) {
        style = 'straight';
      } else {
        style = side === 'left' ? 'hook-left' : 'hook-right';
      }

      const word = isFinisher
        ? 'K.O.!'
        : nextInfo.comicWordPool[Math.floor(Math.random() * nextInfo.comicWordPool.length)];

      const impact: PunchImpact = {
        id: `imp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        xPercent: Math.min(88, Math.max(12, xPercent)),
        yPercent: Math.min(86, Math.max(14, yPercent)),
        side,
        style,
        word,
        damageLevel: nextLevel,
        timestamp: now,
        isFinisher,
      };

      setIsAnimating(true);
      setPunchCount(nextCount);
      setNextGlove(side === 'left' ? 'right' : 'left');
      setActivePunch(impact);
      setFaceShakeKey((k) => k + 1);
      setImpacts((prev) => [...prev.slice(-4), impact]);

      // Clear active glove strike cleanly after animation completes
      window.setTimeout(() => {
        setActivePunch((curr) => (curr?.id === impact.id ? null : curr));
        setIsAnimating(false);
      }, isFinisher ? 440 : 280);

      // Remove floating comic burst cleanly
      window.setTimeout(() => {
        setImpacts((prev) => prev.filter((item) => item.id !== impact.id));
      }, isFinisher ? 1050 : 720);

      // Play non-musical punch impact sound every single punch
      const sfxKey = isFinisher
        ? 'finisher'
        : style === 'straight'
        ? 'jab'
        : side === 'left'
        ? 'hook'
        : nextLevel >= 3
        ? 'uppercut'
        : 'thud';
      void audio.playPunchSfx(sfxKey);

      // Trigger funny human voice reaction based on progressive damage level
      const voiceCategory = getVoiceCategoryForLevel(nextLevel);
      const shouldForceVoice =
        nextCount === 1 || isFinisher || nextLevel > damageLevel;
      void audio.playVoiceReaction(voiceCategory, shouldForceVoice);

      // Special Level 5 finishing banner
      if (isFinisher) {
        finisherTriggeredRef.current = true;
        const msg =
          FINAL_FINISH_MESSAGES[Math.floor(Math.random() * FINAL_FINISH_MESSAGES.length)];
        setFinisherBanner(msg);
      }

      // Trigger funny non-blocking popup periodically or on level-up
      if (nextCount === 1 || nextLevel > damageLevel || nextCount % 3 === 0 || isFinisher) {
        const pool = FUNNY_POPUPS_BY_LEVEL[nextLevel];
        const filtered = pool.filter((m) => m !== lastPopupMsgRef.current);
        const message =
          filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
        lastPopupMsgRef.current = message;
        pushFunnyNotification(message, nextLevel);
        if (nextLevel > damageLevel || isFinisher) {
          void audio.playNotificationPop();
        }
      }

      scheduleSessionSync(nextCount, nextLevel, finisherTriggeredRef.current);
    },
    [
      activeFace,
      audio,
      damageLevel,
      nextGlove,
      punchCount,
      pushFunnyNotification,
      scheduleSessionSync,
    ]
  );

  const restartGame = useCallback(
    (silent = false) => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      // Reset session state (keeps untouched original photo!)
      sessionIdRef.current = null;
      lastSyncedCountRef.current = 0;
      finisherTriggeredRef.current = false;
      lastPunchAtRef.current = 0;

      setPunchCount(0);
      setNextGlove('left');
      setActivePunch(null);
      setImpacts([]);
      setNotifications([]);
      setFinisherBanner(null);
      setIsAnimating(false);
      setFaceShakeKey(0);

      if (!silent) {
        void audio.playWhoosh();
        void audio.playVoiceReaction('restart', true);
        pushFunnyNotification("FRESH FACE! LET'S GO AGAIN!", 0, 'yellow');
      }
    },
    [audio, pushFunnyNotification]
  );

  const announceNewPhoto = useCallback(() => {
    restartGame(true);
    void audio.playWhoosh();
    void audio.playVoiceReaction('change', true);
    pushFunnyNotification('NEW VICTIM DETECTED!', 0, 'pink');
  }, [audio, pushFunnyNotification, restartGame]);

  // Reset stats whenever active face URL changes
  useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  return {
    punchCount,
    damageLevel,
    levelInfo,
    intensityPercent,
    nextGlove,
    activePunch,
    impacts,
    notifications,
    faceShakeKey,
    finisherBanner,
    isAnimating,
    audio,
    triggerPunch,
    restartGame,
    announceNewPhoto,
    dismissFinisherBanner: () => setFinisherBanner(null),
  };
}
