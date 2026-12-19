import type { DamageLevelNumber, VoiceCategory } from '../types';
export { VOICE_REACTIONS_200 as VOICE_CLIPS, TOTAL_PUNCH_REACTION_COUNT } from './voiceReactions200';

/**
 * STRICTLY NO MUSIC.
 * Only short non-musical boxing punch impact SFX, comic pops,
 * and prerecorded human voice reaction clips (with optional graceful
 * browser speech fallback ONLY if the local file is missing and user clicked).
 */

export const PUNCH_SFX_PATHS = {
  jab: '/assets/audio/punches/jab.wav',
  hook: '/assets/audio/punches/hook.wav',
  thud: '/assets/audio/punches/thud.wav',
  uppercut: '/assets/audio/punches/uppercut.wav',
  finisher: '/assets/audio/punches/finisher.wav',
} as const;

export const NOTIFICATION_SFX_PATHS = {
  pop: '/assets/audio/notifications/pop.wav',
  whoosh: '/assets/audio/notifications/whoosh.wav',
} as const;

export function getVoiceCategoryForLevel(level: DamageLevelNumber): VoiceCategory {
  if (level <= 1) return 'first';
  if (level === 2) return 'medium';
  if (level === 3 || level === 4) return 'strong';
  return 'max';
}

export const FUNNY_POPUPS_BY_LEVEL: Record<DamageLevelNumber, string[]> = {
  0: ['TAP THE FACE TO START!'],
  1: [
    'HEY! THAT WAS PERSONAL!',
    'BRO, CALM DOWN!',
    'WHY DID YOU UPLOAD ME?',
    'EXCUSE ME?!',
  ],
  2: [
    'MY FACE IS NOT A BOXING BAG!',
    'BRO, CALM DOWN!',
    'PLEASE STOP! 😭',
    'THIS FACE DESERVES BETTER!',
  ],
  3: [
    'THAT ONE WAS TOO STRONG!',
    'I AM GOING TO REMEMBER THIS!',
    'YOU HAVE NO MERCY!',
    'I NEED A HOLIDAY!',
  ],
  4: [
    'YOU HAVE NO MERCY!',
    'PLEASE STOP! 😭',
    'I NEED A HOLIDAY!',
    'I AM CALLING MY LAWYER!',
  ],
  5: [
    'I AM OFFICIALLY RETIRING!',
    'SOMEONE CALL THE REFEREE!',
    'THIS IS MY FINAL DAY! 💀',
    'CONGRATULATIONS, CHAMPION!',
  ],
};

export const FINAL_FINISH_MESSAGES = [
  'K.O.! That face just applied for early retirement!',
  'LEGENDARY FINISH! Somebody hand this face an ice pack!',
  'STOP THE MATCH! The referee just cried laughing!',
  'MAX COMBO UNLOCKED! Hit Restart for a fresh victim!',
];
