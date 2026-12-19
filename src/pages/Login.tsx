import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { missingFirebaseKeys } from '../services/firebase';

export function Login() {
  const {
    firebaseUser,
    isLocalDemo,
    isConfigured,
    authError,
    clearAuthError,
    signInGuest,
    signInGoogle,
    enterLocalDemo,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busyAction, setBusyAction] = useState<'guest' | 'google' | null>(null);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/game';

  useEffect(() => {
    if (firebaseUser || isLocalDemo) {
      navigate(redirectTo, { replace: true });
    }
  }, [firebaseUser, isLocalDemo, navigate, redirectTo]);

  const handleGuest = async () => {
    clearAuthError();
    setBusyAction('guest');
    const ok = await signInGuest();
    setBusyAction(null);
    if (ok) navigate(redirectTo, { replace: true });
  };

  const handleGoogle = async () => {
    clearAuthError();
    setBusyAction('google');
    const ok = await signInGoogle();
    setBusyAction(null);
    if (ok) navigate(redirectTo, { replace: true });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left playful arcade visual */}
        <div className="text-center lg:text-left space-y-5">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-arcade-violet border-2 border-arcade-ink text-xs font-black uppercase tracking-wider text-arcade-yellow">
            <Sparkles className="w-3.5 h-3.5" />
            Step Into The Ring
          </span>

          <h1 className="font-display text-5xl sm:text-7xl tracking-wide leading-[0.95] text-arcade-cream comic-text-shadow-lg">
            READY TO <span className="text-arcade-yellow">PUNCH?</span>
          </h1>

          <p className="text-base font-semibold text-arcade-cream/80 leading-relaxed max-w-md mx-auto lg:mx-0">
            Jump right in as a Guest with zero registration, or sign in with Google to save your favorite faces privately and keep your punch stats &amp; audio settings across devices.
          </p>

          <div className="hidden lg:flex items-center gap-4 pt-2">
            <img
              src="/assets/gloves/left-glove.svg"
              alt="Left boxing glove"
              className="w-36 h-auto animate-float-slow"
              draggable={false}
            />
            <img
              src="/assets/gloves/right-glove.svg"
              alt="Right boxing glove"
              className="w-36 h-auto animate-float-slow"
              style={{ animationDelay: '0.6s' }}
              draggable={false}
            />
          </div>
        </div>

        {/* Right authentication card */}
        <div className="card-arcade p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <h2 className="font-display text-3xl sm:text-4xl text-arcade-yellow comic-text-shadow">
              CHOOSE YOUR ENTRY
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-arcade-cream/70">
              Powered by Firebase Authentication
            </p>
          </div>

          {/* Honest notice when Firebase .env keys are not yet supplied */}
          {!isConfigured && (
            <div className="rounded-2xl border-2 border-arcade-yellow bg-arcade-purple/90 p-4 space-y-2 text-left">
              <div className="flex items-center gap-2 text-arcade-yellow font-heading font-bold text-sm">
                <Wrench className="w-4 h-4 shrink-0" />
                Firebase Setup Required
              </div>
              <p className="text-xs text-arcade-cream/80 font-semibold leading-relaxed">
                This app uses real Firebase Authentication, Firestore, and Storage — no mock login. Copy <code className="px-1.5 py-0.5 rounded bg-black/30 text-arcade-yellow">.env.example</code> to <code className="px-1.5 py-0.5 rounded bg-black/30 text-arcade-yellow">.env</code> and fill in:
              </p>
              <ul className="text-[11px] font-mono text-arcade-cyan grid grid-cols-1 gap-0.5 pl-2">
                {missingFirebaseKeys.map((k) => (
                  <li key={k}>• VITE_FIREBASE_{k.replace(/([A-Z])/g, '_$1').toUpperCase()}</li>
                ))}
              </ul>
            </div>
          )}

          {authError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-arcade-coral/20 border-2 border-arcade-coral text-sm font-semibold text-arcade-cream">
              <AlertTriangle className="w-5 h-5 text-arcade-coral shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div className="space-y-3.5">
            {/* Option B: Google Login */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={busyAction !== null || !isConfigured}
              className="btn-secondary w-full py-3.5 px-5 text-base"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.87z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.57.38-2.28V6.63H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.99-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.63l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75z" />
              </svg>
              {busyAction === 'google' ? 'Connecting Google…' : 'Continue with Google'}
            </button>

            <div className="flex items-center gap-3 text-xs font-black uppercase tracking-widest text-arcade-cream/50">
              <span className="h-0.5 flex-1 bg-white/15 rounded-full" />
              or
              <span className="h-0.5 flex-1 bg-white/15 rounded-full" />
            </div>

            {/* Option A: Guest Login */}
            <button
              type="button"
              onClick={handleGuest}
              disabled={busyAction !== null || !isConfigured}
              className="btn-primary w-full py-3.5 px-5 text-base"
            >
              <Gamepad2 className="w-5 h-5" />
              {busyAction === 'guest' ? 'Entering as Guest…' : 'Play as Guest (No Sign-Up)'}
            </button>

            {!isConfigured && (
              <button
                type="button"
                onClick={() => {
                  enterLocalDemo();
                  navigate(redirectTo, { replace: true });
                }}
                className="btn-yellow w-full py-3.5 px-5 text-base"
              >
                <Sparkles className="w-5 h-5" />
                Play Local Mode (No Firebase Needed)
              </button>
            )}
          </div>

          <div className="pt-3 border-t-2 border-white/10 space-y-2 text-xs font-semibold text-arcade-cream/70">
            <p className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-arcade-yellow shrink-0" />
              Guests can upgrade to Google later without losing session data.
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-arcade-cyan shrink-0" />
              Uploaded photos are private and protected by Firebase Security Rules.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
