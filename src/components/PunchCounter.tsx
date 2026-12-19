import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Zap } from 'lucide-react';
import type { DamageLevelInfo } from '../types';

interface PunchCounterProps {
  punchCount: number;
  levelInfo: DamageLevelInfo;
  intensityPercent: number;
}

export function PunchCounter({
  punchCount,
  levelInfo,
  intensityPercent,
}: PunchCounterProps) {
  return (
    <div className="w-full max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      {/* Punch Counter Card */}
      <div className="card-arcade px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl border-[3px] border-arcade-ink bg-gradient-to-br from-arcade-yellow to-arcade-orange flex items-center justify-center shadow-arcade-sm shrink-0">
            <Zap className="w-6 h-6 text-arcade-ink fill-arcade-ink" />
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-arcade-cream/70">
              Punches Landed
            </p>
            <div className="h-9 flex items-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={punchCount}
                  initial={{ y: -22, opacity: 0, scale: 1.35 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 22, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                  className="font-display text-4xl leading-none text-arcade-yellow comic-text-shadow"
                >
                  {punchCount}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <span
          className="px-2.5 py-1 rounded-xl border-2 border-arcade-ink text-xs font-black uppercase tracking-wider text-arcade-ink shadow-sm"
          style={{ backgroundColor: levelInfo.badgeColor }}
        >
          {levelInfo.shortLabel}
        </span>
      </div>

      {/* Intensity / Damage Level Meter */}
      <div className="card-arcade px-4 py-3 flex flex-col justify-center gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Flame className="w-4 h-4 text-arcade-coral shrink-0" />
            <span className="text-[11px] font-black uppercase tracking-widest text-arcade-cream/75 truncate">
              Damage: <span className="text-arcade-cream">{levelInfo.name}</span>
            </span>
          </div>
          <span className="text-xs font-heading font-bold text-arcade-yellow shrink-0">
            {intensityPercent}%
          </span>
        </div>

        <div className="w-full h-4 rounded-full bg-arcade-purple border-2 border-arcade-ink overflow-hidden p-[2px]">
          <motion.div
            className="h-full rounded-full"
            initial={false}
            animate={{ width: `${intensityPercent}%` }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            style={{ background: levelInfo.barGradient }}
          />
        </div>

        {/* 5 discrete damage pips */}
        <div className="flex items-center justify-between px-0.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((lvl) => (
            <span
              key={lvl}
              className={`h-1.5 flex-1 mx-0.5 rounded-full border border-arcade-ink transition-colors ${
                levelInfo.level >= lvl
                  ? 'bg-arcade-yellow'
                  : 'bg-arcade-purple/80'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
