import { Link } from 'react-router-dom';

export function LogoMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconClass =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const textClass =
    size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-4xl' : 'text-2xl sm:text-3xl';

  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 group select-none focus:outline-none"
      aria-label="Punch My Face Home"
    >
      <div
        className={`${iconClass} relative rounded-2xl border-[3px] border-arcade-ink bg-gradient-to-br from-arcade-orange via-arcade-coral to-arcade-pink flex items-center justify-center shadow-arcade-sm transition-transform duration-150 group-hover:scale-105 group-hover:-rotate-3`}
      >
        <img
          src="/assets/gloves/left-glove.svg"
          alt=""
          className="w-8 h-8 object-contain drop-shadow-md -rotate-12"
          draggable={false}
        />
        <span className="absolute -top-1 -right-1 w-3 h-3 bg-arcade-yellow rounded-full border-2 border-arcade-ink" />
      </div>
      <span
        className={`${textClass} font-display tracking-wider text-arcade-cream comic-text-shadow leading-none`}
      >
        PUNCH <span className="text-arcade-yellow">MY</span>{' '}
        <span className="text-arcade-pink">FACE</span>
      </span>
    </Link>
  );
}
