import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  LogOut,
  Mic,
  Shield,
  UserCheck,
  Volume2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAudio } from '../hooks/useAudio';
import { GuestUpgradeModal } from '../components/GuestUpgradeModal';
import { VoiceManager } from '../components/VoiceManager';

export function Settings() {
  const {
    profile,
    isGuest,
    settings,
    updateSettings,
    updateDisplayName,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const audio = useAudio({
    settings,
    onUpdateSettings: (p) => void updateSettings(p),
  });

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice((c) => (c === msg ? null : c)), 2600);
  };

  const handleSaveProfile = async () => {
    if (!displayName.trim()) return;
    await updateDisplayName(displayName);
    flashNotice('Display name saved!');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl text-arcade-yellow comic-text-shadow leading-none">
            SETTINGS
          </h1>
          <p className="text-sm font-semibold text-arcade-cream/75 mt-1">
            Preferences save automatically to your account.
          </p>
        </div>

        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-arcade-yellow text-arcade-ink font-heading font-bold text-xs border-2 border-arcade-ink shadow-arcade-sm">
            <CheckCircle2 className="w-4 h-4" />
            {savedNotice}
          </span>
        )}
      </div>

      {/* Audio Preferences (STRICTLY NO MUSIC) */}
      <section className="card-arcade p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Volume2 className="w-6 h-6 text-arcade-yellow" />
          <div>
            <h2 className="font-heading font-bold text-xl">Audio &amp; Voice Reactions</h2>
            <p className="text-xs font-semibold text-arcade-cream/65">
              Voice reactions &amp; boxing punch SFX only — strictly zero music.
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t-2 border-white/10">
          {/* Master Mute Toggle */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-heading font-bold text-sm">Master Audio</p>
              <p className="text-xs text-arcade-cream/65">
                Enable or mute all punch effects and spoken voice reactions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void updateSettings({ muted: !settings.muted })}
              className={`btn-arcade px-4 py-2 text-xs rounded-xl ${
                settings.muted
                  ? 'bg-arcade-coral text-arcade-cream'
                  : 'bg-arcade-yellow text-arcade-ink'
              }`}
            >
              {settings.muted ? 'Muted' : 'Enabled'}
            </button>
          </div>

          {/* Voice Reactions Toggle */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-heading font-bold text-sm flex items-center gap-1.5">
                <Mic className="w-4 h-4 text-arcade-pink" />
                Spoken Voice Reactions
              </p>
              <p className="text-xs text-arcade-cream/65">
                Funny human reactions like “OUCH!”, “STOPPP!”, and “I AM RETIRING!”.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void updateSettings({ voiceEnabled: !settings.voiceEnabled })}
              className={`btn-arcade px-4 py-2 text-xs rounded-xl ${
                settings.voiceEnabled
                  ? 'bg-arcade-pink text-arcade-cream'
                  : 'bg-arcade-purple text-arcade-cream/65 border-white/20'
              }`}
            >
              {settings.voiceEnabled ? 'On' : 'Off'}
            </button>
          </div>

          {/* Voice Volume */}
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs font-heading font-bold">
              <span>Voice Reaction Volume</span>
              <span className="text-arcade-yellow">
                {Math.round(settings.voiceVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.voiceVolume}
              disabled={settings.muted || !settings.voiceEnabled}
              onChange={(e) =>
                void updateSettings({ voiceVolume: parseFloat(e.target.value) })
              }
              className="arcade-slider disabled:opacity-40"
            />
          </label>

          {/* Punch SFX Volume */}
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs font-heading font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-arcade-orange" />
                Punch Impact SFX Volume
              </span>
              <span className="text-arcade-yellow">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              disabled={settings.muted}
              onChange={(e) =>
                void updateSettings({ sfxVolume: parseFloat(e.target.value) })
              }
              className="arcade-slider disabled:opacity-40"
            />
          </label>

          {/* VoiceManager: Male/Female + Custom Voices + Community Voices */}
          <div className="pt-3 border-t-2 border-white/10">
            <VoiceManager
              uid={profile?.uid || 'local-demo'}
              ownerName={profile?.displayName || 'Boxer'}
              settings={settings}
              onUpdateSettings={(partial) => void updateSettings(partial)}
              onTestVoice={() => {
                void audio.unlockAudio();
                void audio.playVoiceReaction('first', true);
              }}
            />
          </div>

          {/* Explicit user-click test buttons */}
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                void audio.unlockAudio();
                void audio.playPunchSfx('hook');
              }}
              disabled={settings.muted}
              className="btn-ghost px-4 py-2 text-xs rounded-xl"
            >
              <Zap className="w-3.5 h-3.5 text-arcade-orange" />
              Test Punch SFX
            </button>
            <button
              type="button"
              onClick={() => {
                void audio.unlockAudio();
                void audio.playVoiceReaction('first', true);
              }}
              disabled={settings.muted || !settings.voiceEnabled}
              className="btn-ghost px-4 py-2 text-xs rounded-xl"
            >
              <Mic className="w-3.5 h-3.5 text-arcade-pink" />
              Test Voice Reaction
            </button>
          </div>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="card-arcade p-6 flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Bell className="w-6 h-6 text-arcade-orange shrink-0 mt-0.5" />
          <div>
            <h2 className="font-heading font-bold text-lg">Funny Popup Notifications</h2>
            <p className="text-xs font-semibold text-arcade-cream/65">
              Show non-blocking comic popups like “BRO, CALM DOWN!” while punching.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            void updateSettings({ notificationsEnabled: !settings.notificationsEnabled })
          }
          className={`btn-arcade px-4 py-2 text-xs rounded-xl shrink-0 ${
            settings.notificationsEnabled
              ? 'bg-arcade-yellow text-arcade-ink'
              : 'bg-arcade-purple text-arcade-cream/65 border-white/20'
          }`}
        >
          {settings.notificationsEnabled ? 'On' : 'Off'}
        </button>
      </section>

      {/* Profile Settings */}
      <section className="card-arcade p-6 space-y-4">
        <h2 className="font-heading font-bold text-xl">Profile Settings</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={60}
            className="flex-1 px-4 py-2.5 rounded-xl bg-arcade-purple border-2 border-arcade-ink text-arcade-cream font-semibold focus:outline-none focus:border-arcade-yellow"
            placeholder="Your arcade nickname"
          />
          <button
            type="button"
            onClick={handleSaveProfile}
            className="btn-yellow px-5 py-2.5 text-sm"
          >
            Save Name
          </button>
        </div>
      </section>

      {/* Privacy & Account Management */}
      <section className="card-arcade p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-arcade-cyan" />
          <h2 className="font-heading font-bold text-xl">Privacy &amp; Account</h2>
        </div>
        <ul className="text-xs sm:text-sm font-semibold text-arcade-cream/75 space-y-1.5 list-disc pl-5">
          <li>All uploaded photographs are stored privately per user UID — never publicly accessible.</li>
          <li>Progressive cartoon damage uses layered visual overlays; original photos are never overwritten.</li>
          <li>Delete any saved photograph permanently from your Profile page at any time.</li>
          <li>Zero background music or external AI voice APIs run during gameplay.</li>
        </ul>

        <div className="flex flex-wrap gap-3 pt-2 border-t-2 border-white/10">
          {isGuest && (
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="btn-yellow px-5 py-2.5 text-sm"
            >
              <UserCheck className="w-4 h-4" />
              Link Google Account
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="btn-arcade bg-arcade-coral text-arcade-cream px-5 py-2.5 text-sm"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </section>

      <GuestUpgradeModal
        isOpen={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        onUpgraded={() => flashNotice('Account upgraded to Google!')}
      />
    </div>
  );
}
