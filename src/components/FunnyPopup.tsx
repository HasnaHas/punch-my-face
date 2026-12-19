import { AnimatePresence, motion } from 'framer-motion';
import type { FunnyNotification } from '../types';

interface FunnyPopupProps {
  notifications: FunnyNotification[];
}

const TONE_STYLES: Record<FunnyNotification['tone'], string> = {
  coral: 'bg-arcade-coral text-arcade-cream',
  pink: 'bg-arcade-pink text-arcade-cream',
  orange: 'bg-arcade-orange text-arcade-ink',
  yellow: 'bg-arcade-yellow text-arcade-ink',
  purple: 'bg-arcade-glow text-arcade-cream',
};

/**
 * Non-blocking animated funny reaction popups positioned cleanly
 * so they NEVER block punching taps on the face.
 */
export function FunnyPopup({ notifications }: FunnyPopupProps) {
  return (
    <div
      className="pointer-events-none fixed top-20 sm:top-24 right-3 sm:right-6 z-40 flex flex-col items-end gap-2.5 max-w-[270px] sm:max-w-[320px]"
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence>
        {notifications.map((note, idx) => (
          <motion.div
            key={note.id}
            initial={{ opacity: 0, x: 60, scale: 0.72, rotate: idx % 2 === 0 ? 5 : -5 }}
            animate={{ opacity: 1, x: 0, scale: 1, rotate: idx % 2 === 0 ? -1.5 : 1.5 }}
            exit={{ opacity: 0, x: 40, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className={`${TONE_STYLES[note.tone]} px-4 py-2.5 rounded-2xl border-[3px] border-arcade-ink shadow-arcade-sm font-heading font-bold text-sm sm:text-base leading-snug text-right`}
          >
            {note.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
