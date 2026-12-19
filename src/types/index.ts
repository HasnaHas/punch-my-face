export type AccountType = 'guest' | 'google';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  accountType: AccountType;
  createdAt: string;
  updatedAt: string;
  totalPunchesAllTime?: number;
  totalSessions?: number;
}

export interface SavedPhoto {
  id: string;
  ownerUid: string;
  label: string;
  fileName: string;
  storagePath: string;
  downloadURL: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  createdAt: string;
  punchCount?: number;
}

export interface GameSession {
  id: string;
  ownerUid: string;
  photoId: string | null;
  photoLabel: string;
  totalPunches: number;
  damageLevel: DamageLevelNumber;
  finisherTriggered: boolean;
  createdAt: string;
  updatedAt: string;
}

export type VoiceGender = 'male' | 'female';
export type VoiceSource = 'builtin' | 'custom' | 'community';

export interface UserSettings {
  uid: string;
  muted: boolean;
  voiceEnabled: boolean;
  voiceGender: VoiceGender;
  voiceSource: VoiceSource;
  selectedCustomVoiceId: string | null;
  selectedCommunityVoiceId: string | null;
  voiceVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  notificationsEnabled: boolean;
  updatedAt: string;
}

export interface CustomVoice {
  id: string;
  ownerUid: string;
  ownerName: string;
  name: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  downloadURL: string;
  isShared: boolean;
  reportCount: number;
  reportedBy: string[];
  createdAt: string;
  updatedAt: string;
}

export type DamageLevelNumber = 0 | 1 | 2 | 3 | 4 | 5;

export interface DamageLevelInfo {
  level: DamageLevelNumber;
  minPunches: number;
  maxPunches: number | null;
  name: string;
  shortLabel: string;
  badgeColor: string;
  barGradient: string;
  shakeIntensity: number;
  shakeRotate: number;
  comicWordPool: string[];
  description: string;
}

export type GloveSide = 'left' | 'right';

export type PunchStyle = 'hook-left' | 'hook-right' | 'straight' | 'finisher';

export interface PunchImpact {
  id: string;
  xPercent: number;
  yPercent: number;
  side: GloveSide;
  style: PunchStyle;
  word: string;
  damageLevel: DamageLevelNumber;
  timestamp: number;
  isFinisher: boolean;
}

export interface FunnyNotification {
  id: string;
  message: string;
  level: DamageLevelNumber;
  tone: 'coral' | 'pink' | 'orange' | 'yellow' | 'purple';
  timestamp: number;
}

export type VoiceCategory =
  | 'first'
  | 'medium'
  | 'strong'
  | 'max'
  | 'restart'
  | 'change';

export interface VoiceClip {
  id: string;
  category: VoiceCategory;
  text: string;
  src: string;
  pitch?: number;
  rate?: number;
}

export interface ActiveFaceImage {
  id: string | null;
  url: string;
  label: string;
  isSaved: boolean;
  isLocalPreview: boolean;
  file?: File;
  width?: number;
  height?: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  width?: number;
  height?: number;
}
