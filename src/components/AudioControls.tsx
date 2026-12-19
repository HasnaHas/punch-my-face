import { Volume2, VolumeX, Mic, MicOff, Zap, Sliders } from 'lucide-react';
import { useState } from 'react';
import type { UserSettings } from '../types';

interface AudioControlsProps {
  settings: UserSettings;
  audioUnlocked: boolean;
  onUnlock: () => void;
  onToggleMute: () => void;
  onChange: (partial: Partial<Omit<UserSettings, 'uid' | 'updatedAt'>>) => void;
  compact?: boolean;
}

/**
 * Strictly Voice & Punch SFX audio controls — NO music controls anywhere.
 */
export function AudioControls({
  settings,
  audioUnlocked,
  onUnlock,
  onToggleMute,
  onChange,
  compact = false,
}: AudioControlsProps) {
  const [expanded, setExpanded] = useState(!compact);

  return (
    <div className="card-arcade p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className={`btn-arcade px-3.5 py-2 text-xs sm:text-sm rounded-xl ${
              settings.muted
                ? 'bg-arcade-coral text-arcade-cream'
                : 'bg-arcade-yellow text-arcade-ink'
            }`}
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {settings.muted ? (
              <>
                <VolumeX className="w-4 h-4" />
                Muted
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                Audio On
              </>
            )}
          </button>

          {!audioUnlocked && !settings.muted && (
            <button
              type="button"
              onClick={onUnlock}
              className="btn-ghost px-3 py-2 text-xs rounded-xl border-arcade-yellow/60 text-arcade-yellow"
            >
              Tap to Enable Sound
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange({ voiceEnabled: !settings.voiceEnabled })}
            className={`btn-arcade px-3 py-2 text-xs rounded-xl ${
              settings.voiceEnabled
                ? 'bg-arcade-pink text-arcade-cream'
                : 'bg-arcade-purple text-arcade-cream/65 border-white/20'
            }`}
            aria-label={settings.voiceEnabled ? 'Disable voice reactions' : 'Enable voice reactions'}
          >
            {settings.voiceEnabled ? (
              <>
                <Mic className="w-3.5 h-3.5" />
                Voices On
              </>
            ) : (
              <>
                <MicOff className="w-3.5 h-3.5" />
                Voices Off
              </>
            )}
          </button>

          {compact && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="btn-ghost p-2 rounded-xl"
              aria-label="Toggle volume sliders"
              title="Volume settings"
            >
              <Sliders className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t-2 border-white/10">
          {/* Voice Reaction Volume */}
          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs font-heading font-bold">
              <span className="inline-flex items-center gap-1.5 text-arcade-cream/90">
                <Mic className="w-3.5 h-3.5 text-arcade-pink" />
                Voice Volume
              </span>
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
              onChange={(e) => onChange({ voiceVolume: parseFloat(e.target.value) })}
              className="arcade-slider disabled:opacity-40"
              aria-label="Voice reaction volume"
            />
          </label>

          {/* Punch SFX Volume */}
          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs font-heading font-bold">
              <span className="inline-flex items-center gap-1.5 text-arcade-cream/90">
                <Zap className="w-3.5 h-3.5 text-arcade-orange" />
                Punch SFX Volume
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
              onChange={(e) => onChange({ sfxVolume: parseFloat(e.target.value) })}
              className="arcade-slider disabled:opacity-40"
              aria-label="Punch sound effects volume"
            />
          </label>
        </div>
      )}

      <p className="text-[11px] font-semibold text-arcade-cream/55">
        Voice reactions & punch sound effects only — zero background music.
      </p>
    </div>
  );
}
