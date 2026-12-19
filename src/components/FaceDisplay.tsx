import { useRef, type PointerEvent, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import type { ActiveFaceImage, DamageLevelNumber, PunchImpact } from '../types';
import { DAMAGE_LEVELS } from '../utils/punchLevels';
import { PunchEffects } from './PunchEffects';

interface FaceDisplayProps {
  face: ActiveFaceImage;
  damageLevel: DamageLevelNumber;
  faceShakeKey: number;
  lastImpact: PunchImpact | null;
  impacts: PunchImpact[];
  onPunch: (xPercent: number, yPercent: number) => void;
}

/**
 * Renders the uploaded photograph prominently in the center with layered,
 * non-graphic, cartoon-style progressive damage overlays.
 *
 * IMPORTANT: Never permanently edits or overwrites the original uploaded photo.
 * All damage is purely visual SVG/CSS layers so Restart restores the original instantly.
 */
export function FaceDisplay({
  face,
  damageLevel,
  faceShakeKey,
  lastImpact,
  impacts,
  onPunch,
}: FaceDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const info = DAMAGE_LEVELS[damageLevel];

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
    onPunch(xPercent, yPercent);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      // Slight natural variation around center
      const x = 35 + Math.random() * 30;
      const y = 35 + Math.random() * 30;
      onPunch(x, y);
    }
  };

  // Directional shake based on glove side
  const dir = lastImpact?.side === 'left' ? 1 : -1;
  const amp = info.shakeIntensity || 8;
  const rot = info.shakeRotate || 3;

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      {/* Level 5 / Level 4 spinning cartoon stars halo around top of head */}
      {damageLevel >= 3 && (
        <motion.div
          className="pointer-events-none absolute -top-6 sm:-top-9 z-20 flex items-center gap-3 sm:gap-5"
          animate={{ rotate: [0, 8, -8, 0], y: [0, -5, 0] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        >
          <svg className="w-8 h-8 sm:w-10 sm:h-10 drop-shadow-md" viewBox="0 0 40 40">
            <polygon
              points="20,2 25,14 38,14 27,22 31,35 20,27 9,35 13,22 2,14 15,14"
              fill="#FFD426"
              stroke="#1A0A2E"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
          {damageLevel >= 4 && (
            <svg className="w-7 h-7 sm:w-9 sm:h-9 -mt-3 drop-shadow-md" viewBox="0 0 40 40">
              <path
                d="M20 4 C28 4, 34 10, 34 18 C34 26, 26 32, 18 32 C12 32, 8 27, 8 21 C8 16, 12 12, 17 12 C21 12, 24 15, 24 19 C24 22, 21 24, 18 24"
                fill="none"
                stroke="#FFF5E4"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          )}
          <svg className="w-8 h-8 sm:w-10 sm:h-10 drop-shadow-md" viewBox="0 0 40 40">
            <polygon
              points="20,2 25,14 38,14 27,22 31,35 20,27 9,35 13,22 2,14 15,14"
              fill={damageLevel === 5 ? '#FF4D5A' : '#FFD426'}
              stroke="#1A0A2E"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>
      )}

      {/* Interactive punch target frame */}
      <motion.div
        ref={containerRef}
        role="button"
        tabIndex={0}
        aria-label={`Punch ${face.label}. Current damage level ${damageLevel}: ${info.name}`}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        key={`face-shake-${faceShakeKey}`}
        initial={false}
        animate={
          faceShakeKey > 0
            ? {
                x: [0, dir * amp, -dir * (amp * 0.72), dir * (amp * 0.4), -dir * (amp * 0.18), 0],
                y: [0, -amp * 0.32, amp * 0.28, -amp * 0.12, 0],
                rotate: [0, dir * rot, -dir * (rot * 0.65), dir * (rot * 0.25), 0],
                scale: [1, 0.93, 1.045, 0.985, 1],
              }
            : { x: 0, y: 0, rotate: 0, scale: 1 }
        }
        transition={{
          duration: lastImpact?.isFinisher ? 0.5 : 0.34,
          ease: 'easeOut',
        }}
        className={`relative w-[240px] h-[290px] sm:w-[290px] sm:h-[340px] md:w-[330px] md:h-[385px] rounded-[2.25rem] border-[5px] cursor-crosshair select-none overflow-hidden shadow-arcade-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-arcade-yellow transition-colors ${
          damageLevel >= 4
            ? 'border-arcade-coral shadow-[0_10px_0_#1A0A2E,0_0_45px_rgba(255,46,136,0.65)]'
            : damageLevel === 5
            ? 'border-arcade-yellow'
            : 'border-arcade-ink'
        }`}
        style={{
          background: '#2E1159',
          touchAction: 'manipulation',
        }}
      >
        {/* Original untouched uploaded photograph */}
        <img
          src={face.url}
          alt={face.label}
          draggable={false}
          className="w-full h-full object-cover object-center pointer-events-none no-drag"
          style={{
            // Slight playful cartoon warmth/tint ONLY as non-destructive CSS filter
            filter:
              damageLevel === 5
                ? 'saturate(1.18) contrast(1.06)'
                : damageLevel >= 3
                ? 'saturate(1.08)'
                : 'none',
          }}
        />

        {/* Progressive Non-Graphic Cartoon Damage Overlays */}
        {damageLevel > 0 && (
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full"
            viewBox="0 0 300 350"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* LEVEL 1: Surprise sweat drop & light cartoon cheek flush */}
            {damageLevel >= 1 && (
              <g>
                <ellipse cx="82" cy="195" rx="28" ry="16" fill="#FF4D5A" opacity="0.22" />
                <ellipse cx="218" cy="195" rx="28" ry="16" fill="#FF4D5A" opacity="0.18" />
                {/* Cute cartoon sweat drop */}
                <path
                  d="M242 86 C250 100, 256 112, 242 118 C228 112, 234 100, 242 86 Z"
                  fill="#76FFF7"
                  stroke="#1A0A2E"
                  strokeWidth="2.5"
                />
                <circle cx="240" cy="108" r="2.2" fill="#FFFFFF" opacity="0.85" />
              </g>
            )}

            {/* LEVEL 2: Cartoon purple bruise puffs & mild cheek swelling */}
            {damageLevel >= 2 && (
              <g>
                <ellipse cx="98" cy="158" rx="30" ry="20" fill="#7B2CBF" opacity="0.34" />
                <ellipse cx="98" cy="158" rx="18" ry="11" fill="#3C096C" opacity="0.28" />
                {/* Swollen glossy cartoon cheek highlight */}
                <ellipse
                  cx="210"
                  cy="202"
                  rx="24"
                  ry="18"
                  fill="#FF7AA2"
                  opacity="0.34"
                />
                <ellipse cx="204" cy="195" rx="7" ry="4" fill="#FFF5E4" opacity="0.45" />
              </g>
            )}

            {/* LEVEL 3: Bigger cartoon bruise, second cheek puff, classic comic band-aid */}
            {damageLevel >= 3 && (
              <g>
                <ellipse cx="202" cy="156" rx="28" ry="19" fill="#6A1B9A" opacity="0.38" />
                <ellipse cx="202" cy="156" rx="16" ry="10" fill="#2A0845" opacity="0.28" />
                {/* Classic playful cartoon band-aid on forehead */}
                <g transform="translate(152, 76) rotate(-18)">
                  <rect
                    x="-28"
                    y="-10"
                    width="56"
                    height="20"
                    rx="7"
                    fill="#FFE1B8"
                    stroke="#1A0A2E"
                    strokeWidth="3"
                  />
                  <rect x="-10" y="-8" width="20" height="16" rx="3" fill="#FFF5E4" />
                  <circle cx="-18" cy="-3" r="1.6" fill="#C49A6C" />
                  <circle cx="-18" cy="3" r="1.6" fill="#C49A6C" />
                  <circle cx="18" cy="-3" r="1.6" fill="#C49A6C" />
                  <circle cx="18" cy="3" r="1.6" fill="#C49A6C" />
                </g>
                {/* Second sweat drop */}
                <path
                  d="M52 108 C58 119, 62 128, 52 132 C42 128, 46 119, 52 108 Z"
                  fill="#76FFF7"
                  stroke="#1A0A2E"
                  strokeWidth="2.5"
                />
              </g>
            )}

            {/* LEVEL 4: Maximum cartoon bruises, dramatic bump, red comic rim vignette */}
            {damageLevel >= 4 && (
              <g>
                <ellipse cx="148" cy="242" rx="36" ry="18" fill="#5A189A" opacity="0.32" />
                {/* Classic goofy cartoon bump on top of head */}
                <ellipse
                  cx="104"
                  cy="52"
                  rx="24"
                  ry="18"
                  fill="#FF4D5A"
                  stroke="#1A0A2E"
                  strokeWidth="3.5"
                />
                <ellipse cx="98" cy="46" rx="8" ry="4" fill="#FFF5E4" opacity="0.7" />
                {/* Second comic band-aid on cheek */}
                <g transform="translate(86, 212) rotate(22)">
                  <rect
                    x="-22"
                    y="-8"
                    width="44"
                    height="16"
                    rx="6"
                    fill="#FFD4D8"
                    stroke="#1A0A2E"
                    strokeWidth="2.8"
                  />
                  <rect x="-8" y="-6" width="16" height="12" rx="2" fill="#FFF5E4" />
                </g>
                {/* Comic red rim */}
                <rect
                  x="0"
                  y="0"
                  width="300"
                  height="350"
                  fill="none"
                  stroke="#FF2E88"
                  strokeWidth="18"
                  opacity="0.35"
                />
              </g>
            )}

            {/* LEVEL 5: Maximum cartoon K.O. flair (dizzy sparkles & comic K.O. stamp) */}
            {damageLevel === 5 && (
              <g>
                <rect
                  x="0"
                  y="0"
                  width="300"
                  height="350"
                  fill="none"
                  stroke="#FFD426"
                  strokeWidth="14"
                  opacity="0.5"
                />
                <g transform="translate(216, 232) rotate(-14)">
                  <rect
                    x="-36"
                    y="-16"
                    width="72"
                    height="32"
                    rx="10"
                    fill="#FFD426"
                    stroke="#1A0A2E"
                    strokeWidth="3.5"
                  />
                  <text
                    x="0"
                    y="8"
                    textAnchor="middle"
                    fontFamily="Bangers, Impact, sans-serif"
                    fontSize="24"
                    fill="#FF1744"
                    stroke="#1A0A2E"
                    strokeWidth="1"
                  >
                    K.O.!
                  </text>
                </g>
              </g>
            )}
          </svg>
        )}

        {/* Comic red pulse flash on Level 4+ hits */}
        {lastImpact && (
          <div
            key={`flash-${lastImpact.id}`}
            className="pointer-events-none absolute inset-0 impact-flash"
            style={{
              background: lastImpact.isFinisher
                ? 'radial-gradient(circle, rgba(255,212,38,0.85) 0%, rgba(255,46,136,0.45) 70%)'
                : damageLevel >= 4
                ? 'radial-gradient(circle, rgba(255,255,255,0.65) 0%, rgba(255,46,136,0.4) 75%)'
                : 'radial-gradient(circle, rgba(255,245,228,0.65) 0%, transparent 72%)',
            }}
          />
        )}

        {/* Comic starburst impacts directly on tap coordinates */}
        <PunchEffects impacts={impacts} />

        {/* Subtle "TAP TO PUNCH" hint pill on fresh face */}
        {damageLevel === 0 && (
          <motion.div
            animate={{ scale: [1, 1.07, 1], y: [0, -3, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-arcade-yellow text-arcade-ink font-display text-lg tracking-wider border-[3px] border-arcade-ink shadow-arcade-sm whitespace-nowrap"
          >
            TAP TO PUNCH!
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
