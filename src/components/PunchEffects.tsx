import { AnimatePresence, motion } from 'framer-motion';
import type { PunchImpact } from '../types';

interface PunchEffectsProps {
  impacts: PunchImpact[];
}

/**
 * Comic-book starburst impact bursts (POW!, BAM!, WHAM!, K.O.!)
 * layered directly over the tap coordinates.
 */
export function PunchEffects({ impacts }: PunchEffectsProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-visible z-20"
      aria-hidden="true"
    >
      <AnimatePresence>
        {impacts.map((imp) => (
          <motion.div
            key={imp.id}
            initial={{ scale: 0.25, opacity: 0, rotate: imp.side === 'left' ? -24 : 24 }}
            animate={{
              scale: imp.isFinisher ? [0.4, 1.65, 1.35] : [0.35, 1.25, 1.05],
              opacity: [0, 1, 1, 0],
              rotate: imp.side === 'left' ? -8 : 8,
            }}
            exit={{ scale: 1.5, opacity: 0 }}
            transition={{
              duration: imp.isFinisher ? 0.95 : 0.62,
              times: [0, 0.22, 0.72, 1],
              ease: 'easeOut',
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{
              left: `${imp.xPercent}%`,
              top: `${imp.yPercent}%`,
              width: imp.isFinisher ? 190 : 128,
              height: imp.isFinisher ? 160 : 108,
            }}
          >
            {/* Expanding comic shockwave ring */}
            <motion.span
              initial={{ scale: 0.3, opacity: 0.9 }}
              animate={{ scale: imp.isFinisher ? 2.4 : 1.7, opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute inset-0 rounded-full border-[5px]"
              style={{
                borderColor: imp.isFinisher ? '#FFD426' : '#FF2E88',
              }}
            />

            {/* Starburst graphic from public/assets/effects/comic-burst.svg */}
            <img
              src="/assets/effects/comic-burst.svg"
              alt=""
              className="w-full h-full object-contain drop-shadow-[0_6px_0_rgba(26,10,46,0.6)]"
              draggable={false}
            />

            {/* Bold comic impact word */}
            <span
              className={`absolute font-display tracking-wider leading-none text-center comic-text-shadow ${
                imp.isFinisher
                  ? 'text-4xl text-arcade-yellow'
                  : 'text-2xl sm:text-3xl text-arcade-coral'
              }`}
              style={{
                transform: `rotate(${imp.side === 'left' ? -6 : 6}deg)`,
              }}
            >
              {imp.word}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
