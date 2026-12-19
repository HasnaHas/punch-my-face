import { motion } from 'framer-motion';
import type { GloveSide, PunchImpact } from '../types';

interface BoxingGlovesProps {
  activePunch: PunchImpact | null;
  nextGlove: GloveSide;
  disabled?: boolean;
}

/**
 * Large animated LEFT and RIGHT glossy 3D boxing gloves positioned
 * dynamically around the face on mobile, tablet, and desktop.
 *
 * Supports:
 * - Left hook
 * - Right hook
 * - Straight punch
 * - Powerful finishing punch (bigger scale + deeper rotation)
 */
export function BoxingGloves({ activePunch, nextGlove, disabled }: BoxingGlovesProps) {
  const isLeftStriking = activePunch?.side === 'left';
  const isRightStriking = activePunch?.side === 'right';

  const getStrikeMotion = (side: GloveSide) => {
    if (!activePunch || activePunch.side !== side) {
      return {
        x: 0,
        y: 0,
        rotate: side === 'left' ? -8 : 8,
        scale: nextGlove === side && !disabled ? 1.04 : 0.96,
      };
    }

    const dir = side === 'left' ? 1 : -1;
    // Map tap coordinates relative to glove resting edge
    const targetOffsetX =
      dir * (90 + (side === 'left' ? activePunch.xPercent : 100 - activePunch.xPercent) * 1.15);
    const targetOffsetY = (activePunch.yPercent - 54) * 2.1;

    if (activePunch.style === 'finisher') {
      return {
        x: [0, -dir * 42, targetOffsetX * 1.08, 0],
        y: [0, 18, targetOffsetY, 0],
        rotate: [side === 'left' ? -8 : 8, -dir * 32, dir * 24, side === 'left' ? -8 : 8],
        scale: [1, 0.9, 1.52, 1],
      };
    }

    if (activePunch.style === 'straight') {
      return {
        x: [0, -dir * 16, targetOffsetX, 0],
        y: [0, 4, targetOffsetY, 0],
        rotate: [side === 'left' ? -8 : 8, -dir * 12, dir * 6, side === 'left' ? -8 : 8],
        scale: [1, 0.94, 1.28, 1],
      };
    }

    // Hook left / Hook right
    return {
      x: [0, -dir * 28, targetOffsetX * 1.02, 0],
      y: [0, 22, targetOffsetY - 12, 0],
      rotate: [side === 'left' ? -10 : 10, -dir * 28, dir * 20, side === 'left' ? -10 : 10],
      scale: [1, 0.92, 1.36, 1],
    };
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-between overflow-visible"
      aria-hidden="true"
    >
      {/* LEFT BOXING GLOVE */}
      <motion.div
        className="relative -ml-6 sm:-ml-12 md:-ml-16 lg:-ml-24 mt-20 sm:mt-16 w-[112px] sm:w-[155px] md:w-[190px] lg:w-[220px] select-none"
        initial={false}
        animate={getStrikeMotion('left')}
        transition={
          isLeftStriking
            ? {
                duration: activePunch?.style === 'finisher' ? 0.42 : 0.27,
                times: [0, 0.2, 0.56, 1],
                ease: [0.22, 1, 0.36, 1],
              }
            : { type: 'spring', stiffness: 260, damping: 20 }
        }
        style={{
          filter: isLeftStriking
            ? 'drop-shadow(0 0 28px rgba(255, 122, 47, 0.85))'
            : nextGlove === 'left' && !disabled
            ? 'drop-shadow(0 10px 22px rgba(255, 46, 136, 0.48))'
            : 'drop-shadow(0 8px 14px rgba(26, 10, 46, 0.5))',
        }}
      >
        <img
          src="/assets/gloves/left-glove.svg"
          alt=""
          className="w-full h-auto no-drag"
          draggable={false}
        />
        {nextGlove === 'left' && !isLeftStriking && !disabled && (
          <span className="hidden sm:inline-block absolute -top-2 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-arcade-yellow text-arcade-ink border-2 border-arcade-ink shadow-sm">
            NEXT
          </span>
        )}
      </motion.div>

      {/* RIGHT BOXING GLOVE */}
      <motion.div
        className="relative -mr-6 sm:-mr-12 md:-mr-16 lg:-mr-24 mt-20 sm:mt-16 w-[112px] sm:w-[155px] md:w-[190px] lg:w-[220px] select-none"
        initial={false}
        animate={getStrikeMotion('right')}
        transition={
          isRightStriking
            ? {
                duration: activePunch?.style === 'finisher' ? 0.42 : 0.27,
                times: [0, 0.2, 0.56, 1],
                ease: [0.22, 1, 0.36, 1],
              }
            : { type: 'spring', stiffness: 260, damping: 20 }
        }
        style={{
          filter: isRightStriking
            ? 'drop-shadow(0 0 28px rgba(255, 46, 136, 0.9))'
            : nextGlove === 'right' && !disabled
            ? 'drop-shadow(0 10px 22px rgba(255, 122, 47, 0.48))'
            : 'drop-shadow(0 8px 14px rgba(26, 10, 46, 0.5))',
        }}
      >
        <img
          src="/assets/gloves/right-glove.svg"
          alt=""
          className="w-full h-auto no-drag"
          draggable={false}
        />
        {nextGlove === 'right' && !isRightStriking && !disabled && (
          <span className="hidden sm:inline-block absolute -top-2 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-arcade-yellow text-arcade-ink border-2 border-arcade-ink shadow-sm">
            NEXT
          </span>
        )}
      </motion.div>
    </div>
  );
}
