import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  Flame,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { DAMAGE_LEVELS } from '../utils/punchLevels';

export function Home() {
  const { firebaseUser } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="relative overflow-hidden">
      {/* Concentric glowing purple rings echoing reference artwork */}
      <div
        className="pointer-events-none absolute top-[10%] left-1/2 -translate-x-1/2 w-[340px] h-[340px] sm:w-[620px] sm:h-[620px] rounded-full border border-white/10 bg-purple-600/15 animate-ring-pulse"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 w-[220px] h-[220px] sm:w-[400px] sm:h-[400px] rounded-full border border-white/15 bg-fuchsia-600/15"
        aria-hidden="true"
      />

      {/* Twinkling sparkles */}
      <div className="pointer-events-none absolute inset-0 max-w-6xl mx-auto" aria-hidden="true">
        {[
          { top: '14%', left: '12%', delay: '0s', size: 'w-5 h-5' },
          { top: '24%', right: '14%', delay: '0.8s', size: 'w-6 h-6' },
          { top: '46%', left: '7%', delay: '1.3s', size: 'w-4 h-4' },
          { top: '52%', right: '8%', delay: '0.4s', size: 'w-5 h-5' },
        ].map((s, idx) => (
          <svg
            key={idx}
            viewBox="0 0 28 28"
            style={{ top: s.top, left: s.left, right: s.right, animationDelay: s.delay }}
            className={`absolute ${s.size} animate-twinkle text-arcade-cream/85`}
          >
            <path
              d="M14 0 L17 11 L28 14 L17 17 L14 28 L11 17 L0 14 L11 11 Z"
              fill="currentColor"
            />
          </svg>
        ))}
      </div>

      {/* HERO */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-arcade-violet border-[3px] border-arcade-ink shadow-arcade-sm mb-6"
        >
          <Sparkles className="w-4 h-4 text-arcade-yellow" />
          <span className="font-heading font-bold text-xs sm:text-sm tracking-wide text-arcade-yellow uppercase">
            Virtual Arcade Boxing Simulator
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="font-display text-6xl sm:text-8xl md:text-9xl tracking-wider leading-[0.92] text-arcade-cream comic-text-shadow-lg"
        >
          PUNCH{' '}
          <span className="text-arcade-yellow">MY</span>{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-b from-arcade-coral via-arcade-pink to-arcade-orange drop-shadow-[0_6px_0_#1A0A2E]">
            FACE
          </span>
        </motion.h1>

        {/* Animated Confronting Gloves + Comic POW! Burst */}
        <div className="relative max-w-2xl mx-auto my-6 sm:my-8 flex items-center justify-center min-h-[160px] sm:min-h-[240px]">
          <motion.img
            src="/assets/gloves/left-glove.svg"
            alt="Left glossy boxing glove"
            initial={{ x: -80, opacity: 0, rotate: -18 }}
            animate={{ x: [0, 14, 0], opacity: 1, rotate: [-10, 4, -10] }}
            transition={{
              opacity: { duration: 0.45 },
              x: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="w-32 sm:w-52 md:w-64 h-auto z-20 -mr-5 sm:-mr-10 drop-shadow-[0_14px_24px_rgba(0,0,0,0.5)] select-none"
            draggable={false}
          />

          <motion.div
            animate={{ scale: [0.95, 1.08, 0.95], rotate: [-4, 4, -4] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 w-24 sm:w-40 flex items-center justify-center shrink-0"
          >
            <img
              src="/assets/effects/comic-burst.svg"
              alt="Comic POW burst"
              className="w-full h-auto"
              draggable={false}
            />
            <span className="absolute font-display text-2xl sm:text-4xl text-arcade-coral comic-text-shadow -rotate-6">
              POW!
            </span>
          </motion.div>

          <motion.img
            src="/assets/gloves/right-glove.svg"
            alt="Right glossy boxing glove"
            initial={{ x: 80, opacity: 0, rotate: 18 }}
            animate={{ x: [0, -14, 0], opacity: 1, rotate: [10, -4, 10] }}
            transition={{
              opacity: { duration: 0.45 },
              x: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="w-32 sm:w-52 md:w-64 h-auto z-20 -ml-5 sm:-ml-10 drop-shadow-[0_14px_24px_rgba(0,0,0,0.5)] select-none"
            draggable={false}
          />
        </div>

        <p className="max-w-xl mx-auto text-base sm:text-lg font-semibold text-arcade-cream/85 leading-relaxed mb-8">
          Upload any photo, tap to unleash animated left &amp; right hooks, stack hilarious cartoon damage overlays, and hear funny spoken reactions — with <strong className="text-arcade-yellow">zero background music</strong>!
        </p>

        {/* Primary CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate(firebaseUser ? '/game' : '/login')}
            className="btn-primary w-full sm:w-auto px-8 py-4 text-lg sm:text-xl rounded-2xl"
          >
            <Gamepad2 className="w-6 h-6" />
            {firebaseUser ? 'Enter The Ring' : 'Start Punching'}
          </button>

          <Link
            to={firebaseUser ? '/profile' : '/login'}
            className="btn-yellow w-full sm:w-auto px-7 py-4 text-base sm:text-lg rounded-2xl"
          >
            <Camera className="w-5 h-5" />
            {firebaseUser ? 'My Saved Faces' : 'Guest or Google Login'}
          </Link>
        </div>

        {/* Quick trust pills */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8 text-xs font-heading font-bold text-arcade-cream/80">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-arcade-violet/80 border-2 border-arcade-ink">
            <ShieldCheck className="w-4 h-4 text-arcade-cyan" />
            Original photo never modified
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-arcade-violet/80 border-2 border-arcade-ink">
            <Volume2 className="w-4 h-4 text-arcade-yellow" />
            Funny voices &amp; punch SFX only (No Music)
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-arcade-violet/80 border-2 border-arcade-ink">
            <Zap className="w-4 h-4 text-arcade-orange" />
            Works on mobile &amp; desktop
          </span>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Upload or Snap',
              desc: 'Pick any JPEG, JPG, PNG, or WEBP photo from your gallery or snap one live with your camera. Private per-user storage!',
              color: 'from-arcade-orange to-arcade-coral',
            },
            {
              step: '02',
              title: 'Tap To Throw Hooks',
              desc: 'Alternate left hooks, right hooks, straights, and a special finishing punch aimed right where you tap.',
              color: 'from-arcade-coral to-arcade-pink',
            },
            {
              step: '03',
              title: 'Laugh At The Chaos',
              desc: 'Unlock 5 levels of goofy non-graphic cartoon damage, POW! explosions, funny popups, and spoken reactions!',
              color: 'from-arcade-pink to-arcade-glow',
            },
          ].map((item) => (
            <div key={item.step} className="card-arcade p-6 flex flex-col gap-3">
              <span
                className={`inline-flex w-fit items-center justify-center px-3 py-1 rounded-xl font-display text-2xl text-arcade-cream border-2 border-arcade-ink shadow-arcade-sm bg-gradient-to-r ${item.color}`}
              >
                STEP {item.step}
              </span>
              <h2 className="font-heading font-bold text-2xl text-arcade-yellow">
                {item.title}
              </h2>
              <p className="text-sm font-semibold text-arcade-cream/80 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PROGRESSIVE DAMAGE PREVIEW */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="card-arcade p-6 sm:p-8 comic-halftone-light">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-arcade-yellow">
                <Flame className="w-4 h-4" />
                5 Cartoon Damage Levels
              </span>
              <h2 className="font-display text-3xl sm:text-5xl tracking-wide text-arcade-cream comic-text-shadow mt-1">
                FROM FRESH FACE TO K.O.!
              </h2>
            </div>
            <p className="text-xs font-semibold text-arcade-cream/70">
              Hit Restart anytime to restore the original photo instantly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {([1, 2, 3, 4, 5] as const).map((lvl) => {
              const info = DAMAGE_LEVELS[lvl];
              return (
                <div
                  key={lvl}
                  className="rounded-2xl border-[3px] border-arcade-ink bg-arcade-purple/85 p-4 flex flex-col gap-2 shadow-arcade-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded-lg border-2 border-arcade-ink text-[11px] font-black text-arcade-ink"
                      style={{ backgroundColor: info.badgeColor }}
                    >
                      {info.shortLabel}
                    </span>
                    <span className="text-[11px] font-bold text-arcade-cream/65">
                      {info.maxPunches ? `${info.minPunches}–${info.maxPunches} hits` : '20+ hits'}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-base text-arcade-cream">
                    {info.name}
                  </h3>
                  <p className="text-xs text-arcade-cream/70 font-semibold leading-snug">
                    {info.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
