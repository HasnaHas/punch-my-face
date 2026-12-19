import { useState } from 'react';
import { X, ShieldCheck, BookmarkPlus, AlertTriangle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface GuestUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgraded?: () => void;
}

export function GuestUpgradeModal({
  isOpen,
  onClose,
  onUpgraded,
}: GuestUpgradeModalProps) {
  const { upgradeGuestWithGoogle, authError, clearAuthError } = useAuth();
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleUpgrade = async () => {
    setBusy(true);
    clearAuthError();
    const res = await upgradeGuestWithGoogle();
    setBusy(false);
    if (res.success) {
      onUpgraded?.();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-title"
    >
      <div className="card-arcade w-full max-w-md p-6 space-y-5 relative text-center">
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost p-2 rounded-xl absolute top-4 right-4"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-arcade-yellow to-arcade-orange border-[3px] border-arcade-ink flex items-center justify-center shadow-arcade-sm">
          <BookmarkPlus className="w-8 h-8 text-arcade-ink" />
        </div>

        <div className="space-y-2">
          <h3
            id="upgrade-title"
            className="font-display text-3xl tracking-wide text-arcade-yellow comic-text-shadow"
          >
            SAVE PHOTOS FOREVER!
          </h3>
          <p className="text-sm font-semibold text-arcade-cream/85 leading-relaxed">
            You’re playing as a Guest. Link your Google account to save private photos, track your punch history, and keep your audio preferences across devices — your guest session data stays preserved!
          </p>
        </div>

        {authError && (
          <div className="flex items-start gap-2 p-3 rounded-2xl bg-arcade-coral/20 border-2 border-arcade-coral text-xs font-semibold text-left">
            <AlertTriangle className="w-4 h-4 text-arcade-coral shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleUpgrade}
            disabled={busy}
            className="btn-secondary w-full py-3 text-sm sm:text-base"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.87z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.57.38-2.28V6.63H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.99-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.63l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75z" />
            </svg>
            {busy ? 'Linking account…' : 'Link Google Account'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-ghost w-full py-2.5 text-xs"
          >
            Maybe later — keep playing as Guest
          </button>
        </div>

        <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-arcade-cream/60">
          <ShieldCheck className="w-3.5 h-3.5 text-arcade-cyan" />
          Private per-user storage — nobody else can see your photos.
        </p>
      </div>
    </div>
  );
}
