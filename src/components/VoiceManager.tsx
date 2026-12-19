import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Flag,
  Globe,
  Mic,
  Play,
  Share2,
  Square,
  Trash2,
  Upload,
  User,
  AlertTriangle,
} from 'lucide-react';
import type { CustomVoice, UserSettings } from '../types';
import {
  deleteCustomVoice,
  listCommunityVoices,
  listUserCustomVoices,
  reportCommunityVoice,
  toggleShareCustomVoice,
  uploadCustomVoice,
  validateAudioFile,
} from '../services/voiceService';
import { formatFileSize } from '../utils/validators';
import { TOTAL_PUNCH_REACTION_COUNT } from '../utils/voiceReactions200';

interface VoiceManagerProps {
  uid: string;
  ownerName: string;
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<Omit<UserSettings, 'uid' | 'updatedAt'>>) => void;
  onTestVoice: () => void;
}

export function VoiceManager({
  uid,
  ownerName,
  settings,
  onUpdateSettings,
  onTestVoice,
}: VoiceManagerProps) {
  const [customVoices, setCustomVoices] = useState<CustomVoice[]>([]);
  const [communityVoices, setCommunityVoices] = useState<CustomVoice[]>([]);
  const [voiceName, setVoiceName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [tab, setTab] = useState<'custom' | 'community'>('custom');

  const fileRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const loadVoices = useCallback(async () => {
    const [mine, shared] = await Promise.all([
      listUserCustomVoices(uid).catch(() => []),
      listCommunityVoices().catch(() => []),
    ]);
    setCustomVoices(mine);
    setCommunityVoices(shared);
  }, [uid]);

  useEffect(() => {
    void loadVoices();
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, [loadVoices]);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setPlayingId(null);
  };

  const togglePreview = (voice: CustomVoice) => {
    if (playingId === voice.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(voice.downloadURL);
    audio.volume = Math.min(1, Math.max(0, settings.voiceVolume));
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => {
      setPlayingId(null);
      setError('Could not play this audio file.');
    };
    previewAudioRef.current = audio;
    setPlayingId(voice.id);
    void audio.play().catch(() => {
      setPlayingId(null);
      setError('Playback was blocked. Tap again to preview.');
    });
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const check = validateAudioFile(file);
    if (!check.valid) {
      setError(check.error || 'Invalid audio file.');
      return;
    }

    setUploading(true);
    setUploadPct(0);
    try {
      const created = await uploadCustomVoice(
        uid,
        ownerName,
        file,
        voiceName,
        setUploadPct
      );
      setCustomVoices((prev) => [created, ...prev]);
      setVoiceName('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (voice: CustomVoice) => {
    stopPreview();
    await deleteCustomVoice(voice);
    setCustomVoices((prev) => prev.filter((v) => v.id !== voice.id));
    setCommunityVoices((prev) => prev.filter((v) => v.id !== voice.id));
    if (settings.selectedCustomVoiceId === voice.id) {
      onUpdateSettings({ voiceSource: 'builtin', selectedCustomVoiceId: null });
    }
  };

  const handleToggleShare = async (voice: CustomVoice) => {
    const nextShared = !voice.isShared;
    await toggleShareCustomVoice(voice.id, nextShared);
    setCustomVoices((prev) =>
      prev.map((v) => (v.id === voice.id ? { ...v, isShared: nextShared } : v))
    );
    void loadVoices();
  };

  const handleReport = async (voice: CustomVoice) => {
    if (voice.reportedBy.includes(uid)) return;
    await reportCommunityVoice(voice.id, uid);
    setCommunityVoices((prev) =>
      prev
        .map((v) =>
          v.id === voice.id
            ? {
                ...v,
                reportCount: v.reportCount + 1,
                reportedBy: [...v.reportedBy, uid],
              }
            : v
        )
        .filter((v) => v.reportCount < 3)
    );
  };

  return (
    <div className="space-y-5">
      {/* 1. Built-in 200 Funny Reactions + Male/Female Selector */}
      <div className="rounded-2xl bg-arcade-purple/75 border-2 border-arcade-ink p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-heading font-bold text-sm text-arcade-yellow">
              Built-In Funny Voices ({TOTAL_PUNCH_REACTION_COUNT} Unique Reactions)
            </p>
            <p className="text-xs text-arcade-cream/70">
              Switch between Male &amp; Female voices anytime — affects every punch immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ voiceSource: 'builtin' })}
            className={`btn-arcade px-3 py-1.5 text-xs rounded-xl ${
              settings.voiceSource === 'builtin'
                ? 'bg-arcade-yellow text-arcade-ink'
                : 'bg-arcade-violet text-arcade-cream border-white/20'
            }`}
          >
            {settings.voiceSource === 'builtin' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Active
              </>
            ) : (
              'Use Built-In'
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ voiceGender: 'male', voiceSource: 'builtin' })
            }
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              settings.voiceGender === 'male'
                ? 'bg-arcade-cyan text-arcade-ink'
                : 'bg-arcade-violet text-arcade-cream border-white/20'
            }`}
          >
            <User className="w-4 h-4" />
            Male Voice
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ voiceGender: 'female', voiceSource: 'builtin' })
            }
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              settings.voiceGender === 'female'
                ? 'bg-arcade-pink text-arcade-cream'
                : 'bg-arcade-violet text-arcade-cream border-white/20'
            }`}
          >
            <Mic className="w-4 h-4" />
            Female Voice
          </button>
        </div>

        <button
          type="button"
          onClick={onTestVoice}
          disabled={settings.muted || !settings.voiceEnabled}
          className="btn-ghost px-3.5 py-2 text-xs rounded-xl"
        >
          <Play className="w-3.5 h-3.5 text-arcade-yellow" />
          Test {settings.voiceGender === 'female' ? 'Female' : 'Male'} Reaction
        </button>
      </div>

      {/* 2. Custom Voices & Community Voices Tabs */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              tab === 'custom'
                ? 'bg-arcade-yellow text-arcade-ink'
                : 'bg-arcade-purple text-arcade-cream border-white/15'
            }`}
          >
            <Upload className="w-4 h-4" />
            My Custom Voices ({customVoices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('community')}
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              tab === 'community'
                ? 'bg-arcade-yellow text-arcade-ink'
                : 'bg-arcade-purple text-arcade-cream border-white/15'
            }`}
          >
            <Globe className="w-4 h-4" />
            Community Voices ({communityVoices.length})
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-2xl bg-arcade-coral/20 border-2 border-arcade-coral text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-arcade-coral shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'custom' && (
          <div className="space-y-3">
            {/* Upload Box */}
            <div className="rounded-2xl bg-arcade-purple/60 border-2 border-dashed border-arcade-yellow/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  maxLength={50}
                  placeholder="Voice name (e.g., Funny Scream)"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-arcade-violet border-2 border-arcade-ink text-xs sm:text-sm font-semibold text-arcade-cream focus:outline-none focus:border-arcade-yellow"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm,audio/mp4,.mp3,.wav,.ogg,.webm,.m4a"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="custom-voice-upload"
                />
                <label
                  htmlFor="custom-voice-upload"
                  className="btn-primary px-4 py-2 text-xs sm:text-sm rounded-xl cursor-pointer shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  {uploading ? `Uploading ${uploadPct}%` : 'Upload Audio'}
                </label>
              </div>
              <p className="text-[11px] font-semibold text-arcade-cream/60">
                Supports MP3, WAV, OGG, WEBM, M4A (max 5 MB). Private by default unless you share it.
              </p>
            </div>

            {customVoices.length === 0 ? (
              <p className="text-xs font-semibold text-arcade-cream/60 text-center py-4">
                No custom voice recordings uploaded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {customVoices.map((v) => {
                  const isSelected =
                    settings.voiceSource === 'custom' &&
                    settings.selectedCustomVoiceId === v.id;
                  return (
                    <div
                      key={v.id}
                      className={`rounded-2xl border-2 p-3 flex flex-wrap items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-arcade-plum/90 border-arcade-yellow'
                          : 'bg-arcade-purple/80 border-arcade-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-heading font-bold text-sm truncate">
                          {v.name}
                        </p>
                        <p className="text-[11px] text-arcade-cream/60">
                          {formatFileSize(v.sizeBytes)} •{' '}
                          {v.isShared ? 'Shared to Community' : 'Private'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglePreview(v)}
                          className="btn-ghost p-2 rounded-xl"
                          aria-label={`Preview ${v.name}`}
                        >
                          {playingId === v.id ? (
                            <Square className="w-3.5 h-3.5 text-arcade-coral" />
                          ) : (
                            <Play className="w-3.5 h-3.5 text-arcade-yellow" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              voiceSource: 'custom',
                              selectedCustomVoiceId: v.id,
                            })
                          }
                          className={`btn-arcade px-3 py-1.5 text-xs rounded-xl ${
                            isSelected
                              ? 'bg-arcade-yellow text-arcade-ink'
                              : 'bg-arcade-violet text-arcade-cream border-white/20'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Use'}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleShare(v)}
                          className={`btn-ghost px-2.5 py-1.5 text-xs rounded-xl ${
                            v.isShared ? 'text-arcade-cyan border-arcade-cyan/50' : ''
                          }`}
                          title={v.isShared ? 'Unshare from Community' : 'Share to Community Voices'}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          {v.isShared ? 'Shared' : 'Share'}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(v)}
                          className="btn-ghost p-2 rounded-xl text-arcade-coral"
                          aria-label={`Delete ${v.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'community' && (
          <div className="space-y-2">
            {communityVoices.length === 0 ? (
              <div className="rounded-2xl bg-arcade-purple/60 border-2 border-white/10 p-6 text-center space-y-1">
                <p className="font-heading font-bold text-sm">
                  No Community Voices shared yet
                </p>
                <p className="text-xs text-arcade-cream/65">
                  Upload a custom voice and click “Share” to make it available here!
                </p>
              </div>
            ) : (
              communityVoices.map((v) => {
                const isSelected =
                  settings.voiceSource === 'community' &&
                  settings.selectedCommunityVoiceId === v.id;
                const alreadyReported = v.reportedBy.includes(uid);
                return (
                  <div
                    key={v.id}
                    className={`rounded-2xl border-2 p-3 flex flex-wrap items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-arcade-plum/90 border-arcade-yellow'
                        : 'bg-arcade-purple/80 border-arcade-ink'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-sm truncate">{v.name}</p>
                      <p className="text-[11px] text-arcade-cream/60">
                        By {v.ownerName}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePreview(v)}
                        className="btn-ghost p-2 rounded-xl"
                        aria-label={`Preview ${v.name}`}
                      >
                        {playingId === v.id ? (
                          <Square className="w-3.5 h-3.5 text-arcade-coral" />
                        ) : (
                          <Play className="w-3.5 h-3.5 text-arcade-yellow" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            voiceSource: 'community',
                            selectedCommunityVoiceId: v.id,
                          })
                        }
                        className={`btn-arcade px-3 py-1.5 text-xs rounded-xl ${
                          isSelected
                            ? 'bg-arcade-yellow text-arcade-ink'
                            : 'bg-arcade-violet text-arcade-cream border-white/20'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Use'}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleReport(v)}
                        disabled={alreadyReported}
                        className="btn-ghost p-2 rounded-xl text-arcade-coral disabled:opacity-40"
                        title={alreadyReported ? 'Already reported' : 'Report inappropriate voice'}
                        aria-label={`Report ${v.name}`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
