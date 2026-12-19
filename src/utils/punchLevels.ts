import type { DamageLevelInfo, DamageLevelNumber } from '../types';

export const DAMAGE_LEVELS: Record<DamageLevelNumber, DamageLevelInfo> = {
  0: {
    level: 0,
    minPunches: 0,
    maxPunches: 0,
    name: 'Fresh Face',
    shortLabel: 'READY',
    badgeColor: '#2AD8D2',
    barGradient: 'linear-gradient(90deg, #2AD8D2 0%, #5CF2ED 100%)',
    shakeIntensity: 0,
    shakeRotate: 0,
    comicWordPool: ['TAP!'],
    description: 'Pristine and totally unpunched… for now.',
  },
  1: {
    level: 1,
    minPunches: 1,
    maxPunches: 3,
    name: 'Wait… Huh?',
    shortLabel: 'LVL 1',
    badgeColor: '#FFD426',
    barGradient: 'linear-gradient(90deg, #FFD426 0%, #FFAE2B 100%)',
    shakeIntensity: 8,
    shakeRotate: 3.5,
    comicWordPool: ['BOP!', 'TAP!', 'OOPS!', 'BOOP!'],
    description: 'Small face shake and funny surprise effects.',
  },
  2: {
    level: 2,
    minPunches: 4,
    maxPunches: 7,
    name: 'Cartoon Bruises',
    shortLabel: 'LVL 2',
    badgeColor: '#FF9130',
    barGradient: 'linear-gradient(90deg, #FFAE2B 0%, #FF7A2F 100%)',
    shakeIntensity: 13,
    shakeRotate: 5.5,
    comicWordPool: ['POW!', 'SMACK!', 'BONK!', 'WHAP!'],
    description: 'Cartoon bruises, slight swelling, stronger impact.',
  },
  3: {
    level: 3,
    minPunches: 8,
    maxPunches: 12,
    name: 'Major Wobble',
    shortLabel: 'LVL 3',
    badgeColor: '#FF5E4D',
    barGradient: 'linear-gradient(90deg, #FF7A2F 0%, #FF4D5A 100%)',
    shakeIntensity: 19,
    shakeRotate: 8,
    comicWordPool: ['BAM!', 'WHAM!', 'CRUNCH!', 'THWACK!'],
    description: 'Bigger cartoon bruises, puffy swelling, dramatic sparks.',
  },
  4: {
    level: 4,
    minPunches: 13,
    maxPunches: 20,
    name: 'Red Alert!',
    shortLabel: 'LVL 4',
    badgeColor: '#FF2E88',
    barGradient: 'linear-gradient(90deg, #FF4D5A 0%, #FF2E88 100%)',
    shakeIntensity: 26,
    shakeRotate: 11,
    comicWordPool: ['KABOOM!', 'SMASH!', 'ZAP!', 'OUCH!'],
    description: 'Maximum cartoon bruises, wild shaking, red comic shockwaves.',
  },
  5: {
    level: 5,
    minPunches: 21,
    maxPunches: null,
    name: 'LEGENDARY K.O.!',
    shortLabel: 'MAX K.O.',
    badgeColor: '#FF1744',
    barGradient: 'linear-gradient(90deg, #FF2E88 0%, #FF4D5A 50%, #FFD426 100%)',
    shakeIntensity: 34,
    shakeRotate: 14,
    comicWordPool: ['K.O.!', 'ULTIMATE POW!', 'MEGA BAM!', 'RETIRED!'],
    description: 'Maximum cartoon effects, special finishing punch, pure comedy!',
  },
};

export function getDamageLevel(punchCount: number): DamageLevelNumber {
  if (punchCount <= 0) return 0;
  if (punchCount <= 3) return 1;
  if (punchCount <= 7) return 2;
  if (punchCount <= 12) return 3;
  if (punchCount <= 20) return 4;
  return 5;
}

export function getDamageLevelInfo(punchCount: number): DamageLevelInfo {
  return DAMAGE_LEVELS[getDamageLevel(punchCount)];
}

/**
 * Returns a 0..100 progress percentage toward MAX level (21+ punches).
 */
export function getIntensityPercent(punchCount: number): number {
  const capped = Math.min(21, Math.max(0, punchCount));
  return Math.round((capped / 21) * 100);
}
