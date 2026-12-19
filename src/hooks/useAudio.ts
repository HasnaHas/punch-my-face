import { useCallback, useEffect, useRef, useState } from 'react';
import type { UserSettings, VoiceCategory, VoiceClip } from '../types';
import {
  NOTIFICATION_SFX_PATHS,
  PUNCH_SFX_PATHS,
  VOICE_CLIPS,
} from '../utils/voiceMessages';

/**
 * Reusable non-musical audio manager for PUNCH MY FACE.
 *
 * STRICTLY NO MUSIC:
 * - Only individual boxing punch impact SFX (`punches/*.wav`)
 * - Subtle non-musical comic notification pop (`notifications/pop.wav`)
 * - Short human spoken voice reactions (`reactions/<category>/*.wav`)
 * - Zero autoplay before user interaction
 * - Graceful handling of missing local voice files with optional SpeechSynthesis fallback
 * - Prevents repetitive lines & prevents overlapping voices
 */

type PunchSfxKey = keyof typeof PUNCH_SFX_PATHS;

interface UseAudioOptions {
  settings: UserSettings;
  onUpdateSettings?: (partial: Partial<Omit<UserSettings, 'uid' | 'updatedAt'>>) => void;
  activeCustomVoiceUrl?: string | null;
}

const VOICE_COOLDOWN_MS = 950;
const RECENT_HISTORY_LIMIT = 25;

const FEMALE_VOICE_HINTS = [
  'female', 'zira', 'samantha', 'victoria', 'karen', 'jenny', 'aria', 'susan',
  'hazel', 'moira', 'tessa', 'fiona', 'veena', 'google uk english female',
];
const MALE_VOICE_HINTS = [
  'male', 'david', 'mark', 'guy', 'daniel', 'alex', 'fred', 'george',
  'ryan', 'chris', 'james', 'rishi', 'google uk english male',
];

export function useAudio({
  settings,
  onUpdateSettings,
  activeCustomVoiceUrl,
}: UseAudioOptions) {
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const bufferCacheRef = useRef<Map<string, AudioBuffer>>(new Map());
  const missingUrlRef = useRef<Set<string>>(new Set());
  const activeVoiceElRef = useRef<HTMLAudioElement | null>(null);
  const recentVoiceIdsRef = useRef<string[]>([]);
  const lastVoiceTimeRef = useRef<number>(0);
  const preloadedRef = useRef(false);

  const getOrCreateContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    return audioCtxRef.current;
  }, []);

  const loadBuffer = useCallback(
    async (url: string): Promise<AudioBuffer | null> => {
      if (missingUrlRef.current.has(url)) return null;
      const cached = bufferCacheRef.current.get(url);
      if (cached) return cached;

      const ctx = getOrCreateContext();
      if (!ctx) return null;

      try {
        const res = await fetch(url);
        if (!res.ok) {
          missingUrlRef.current.add(url);
          return null;
        }
        const arrayBuf = await res.arrayBuffer();
        // Guard against Vite SPA fallback returning HTML for missing audio files
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html') || arrayBuf.byteLength < 64) {
          missingUrlRef.current.add(url);
          return null;
        }
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        bufferCacheRef.current.set(url, decoded);
        return decoded;
      } catch {
        missingUrlRef.current.add(url);
        return null;
      }
    },
    [getOrCreateContext]
  );

  /**
   * Explicitly unlock Web Audio after user interaction (click/tap or "Enable Audio").
   */
  const unlockAudio = useCallback(async () => {
    const ctx = getOrCreateContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume failure
      }
    }
    setAudioUnlocked(true);

    if (!preloadedRef.current) {
      preloadedRef.current = true;
      const sfxUrls = [
        ...Object.values(PUNCH_SFX_PATHS),
        ...Object.values(NOTIFICATION_SFX_PATHS),
      ];
      void Promise.all(sfxUrls.map((u) => loadBuffer(u)));
    }
  }, [getOrCreateContext, loadBuffer]);

  const playBuffer = useCallback(
    async (url: string, volume: number): Promise<boolean> => {
      if (volume <= 0) return false;
      const ctx = getOrCreateContext();
      if (!ctx) return false;

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          return false;
        }
      }

      const buffer = await loadBuffer(url);
      if (!buffer) return false;

      try {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buffer;
        gain.gain.value = Math.min(1, Math.max(0, volume));
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        return true;
      } catch {
        return false;
      }
    },
    [getOrCreateContext, loadBuffer]
  );

  const playPunchSfx = useCallback(
    async (key?: PunchSfxKey) => {
      if (settings.muted || settings.sfxVolume <= 0) return;

      if (!audioUnlocked) {
        await unlockAudio();
      }

      const chosenKey: PunchSfxKey =
        key ??
        (['jab', 'hook', 'thud', 'uppercut'][
          Math.floor(Math.random() * 4)
        ] as PunchSfxKey);

      const url = PUNCH_SFX_PATHS[chosenKey];
      const played = await playBuffer(url, settings.sfxVolume);
      if (!played) {
        // Graceful HTMLAudio fallback if Web Audio decoding failed
        if (!missingUrlRef.current.has(url)) {
          try {
            const el = new Audio(url);
            el.volume = Math.min(1, Math.max(0, settings.sfxVolume));
            await el.play();
          } catch {
            // Silently ignore missing/blocked audio
          }
        }
      }
    },
    [audioUnlocked, playBuffer, settings.muted, settings.sfxVolume, unlockAudio]
  );

  const playNotificationPop = useCallback(async () => {
    if (settings.muted || settings.sfxVolume <= 0 || !audioUnlocked) return;
    await playBuffer(NOTIFICATION_SFX_PATHS.pop, settings.sfxVolume * 0.55);
  }, [audioUnlocked, playBuffer, settings.muted, settings.sfxVolume]);

  const playWhoosh = useCallback(async () => {
    if (settings.muted || settings.sfxVolume <= 0 || !audioUnlocked) return;
    await playBuffer(NOTIFICATION_SFX_PATHS.whoosh, settings.sfxVolume * 0.6);
  }, [audioUnlocked, playBuffer, settings.muted, settings.sfxVolume]);

  const stopActiveVoice = useCallback(() => {
    if (activeVoiceElRef.current) {
      try {
        activeVoiceElRef.current.pause();
        activeVoiceElRef.current.currentTime = 0;
      } catch {
        // Ignore
      }
      activeVoiceElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, []);

  const pickNonRepeatingClip = useCallback((category: VoiceCategory): VoiceClip => {
    const pool = VOICE_CLIPS[category];
    if (pool.length <= 1) return pool[0];
    const recent = recentVoiceIdsRef.current;
    const candidates = pool.filter((c) => !recent.includes(c.id));
    const sourcePool = candidates.length > 0 ? candidates : pool;
    const chosen = sourcePool[Math.floor(Math.random() * sourcePool.length)] || pool[0];
    recentVoiceIdsRef.current = [...recent.slice(-(RECENT_HISTORY_LIMIT - 1)), chosen.id];
    return chosen;
  }, []);

  const selectVoiceForGender = useCallback(
    (gender: 'male' | 'female'): SpeechSynthesisVoice | null => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return null;

      const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const pool = english.length > 0 ? english : voices;
      const hints = gender === 'female' ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;

      const matched = pool.find((v) =>
        hints.some((h) => v.name.toLowerCase().includes(h))
      );
      if (matched) return matched;

      // Fallback: pick distinct index if multiple English voices exist
      if (pool.length >= 2) {
        return gender === 'female' ? pool[1] : pool[0];
      }
      return pool[0];
    },
    []
  );

  const speakFallback = useCallback(
    (clip: VoiceClip) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clip.text);
        const gender = settings.voiceGender === 'female' ? 'female' : 'male';
        const matchedVoice = selectVoiceForGender(gender);
        if (matchedVoice) {
          utter.voice = matchedVoice;
        }
        utter.volume = Math.min(1, Math.max(0, settings.voiceVolume));
        // Distinct funny pitch & rate per gender
        const basePitch = gender === 'female' ? 1.24 : 0.88;
        const jitter = ((clip.pitch ?? 1.1) - 1.1) * 0.4;
        utter.pitch = Math.min(1.6, Math.max(0.65, basePitch + jitter));
        utter.rate = clip.rate ?? 1.08;
        utter.lang = 'en-US';
        window.speechSynthesis.speak(utter);
      } catch {
        // Gracefully ignore speech synthesis errors
      }
    },
    [selectVoiceForGender, settings.voiceGender, settings.voiceVolume]
  );

  const playVoiceReaction = useCallback(
    async (category: VoiceCategory, force = false) => {
      if (settings.muted || !settings.voiceEnabled || settings.voiceVolume <= 0) {
        return null;
      }

      const now = Date.now();
      if (!force && now - lastVoiceTimeRef.current < VOICE_COOLDOWN_MS) {
        return null;
      }

      if (!audioUnlocked) {
        await unlockAudio();
      }

      lastVoiceTimeRef.current = now;
      stopActiveVoice();

      const clip = pickNonRepeatingClip(category);
      setLastSpokenText(clip.text);

      // If user selected a Custom or Community voice recording, play it
      if (
        (settings.voiceSource === 'custom' || settings.voiceSource === 'community') &&
        activeCustomVoiceUrl
      ) {
        try {
          const customEl = new Audio(activeCustomVoiceUrl);
          customEl.volume = Math.min(1, Math.max(0, settings.voiceVolume));
          activeVoiceElRef.current = customEl;
          await customEl.play();
          return clip.text;
        } catch {
          // Fall through to built-in voice if custom audio fails
        }
      }

      // Prefer local prerecorded WAV/MP3 asset if present
      if (!missingUrlRef.current.has(clip.src)) {
        try {
          const probe = await fetch(clip.src, { method: 'HEAD' });
          const ctype = probe.headers.get('content-type') || '';
          if (probe.ok && !ctype.includes('text/html')) {
            const audioEl = new Audio(clip.src);
            audioEl.volume = Math.min(1, Math.max(0, settings.voiceVolume));
            activeVoiceElRef.current = audioEl;
            await audioEl.play();
            return clip.text;
          }
          missingUrlRef.current.add(clip.src);
        } catch {
          missingUrlRef.current.add(clip.src);
        }
      }

      // Spoken voice synthesis with Male/Female selection across all 200 reactions
      speakFallback(clip);
      return clip.text;
    },
    [
      activeCustomVoiceUrl,
      audioUnlocked,
      pickNonRepeatingClip,
      settings.muted,
      settings.voiceEnabled,
      settings.voiceSource,
      settings.voiceVolume,
      speakFallback,
      stopActiveVoice,
      unlockAudio,
    ]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !settings.muted;
    if (nextMuted) {
      stopActiveVoice();
    } else {
      void unlockAudio();
    }
    onUpdateSettings?.({ muted: nextMuted });
  }, [onUpdateSettings, settings.muted, stopActiveVoice, unlockAudio]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopActiveVoice();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {
          // Ignore close error
        });
      }
    };
  }, [stopActiveVoice]);

  return {
    audioUnlocked,
    lastSpokenText,
    unlockAudio,
    playPunchSfx,
    playVoiceReaction,
    playNotificationPop,
    playWhoosh,
    toggleMute,
    stopActiveVoice,
  };
}
