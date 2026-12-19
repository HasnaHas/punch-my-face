import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Gamepad2,
  User,
  Settings,
  LogOut,
  Volume2,
  VolumeX,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { LogoMark } from './LogoMark';
import { useAuth } from '../hooks/useAuth';

export function Header() {
  const { firebaseUser, profile, isGuest, settings, updateSettings, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const toggleMute = () => {
    void updateSettings({ muted: !settings.muted });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-heading font-bold text-sm border-2 transition-all ${
      isActive
        ? 'bg-arcade-yellow text-arcade-ink border-arcade-ink shadow-arcade-sm'
        : 'text-arcade-cream/90 border-transparent hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-lg bg-arcade-purple/85 border-b-[3px] border-arcade-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-3">
        <LogoMark size="sm" />

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="Primary navigation">
          <NavLink to="/game" className={navLinkClass}>
            <Gamepad2 className="w-4 h-4" />
            Play
          </NavLink>
          {firebaseUser && (
            <>
              <NavLink to="/profile" className={navLinkClass}>
                <User className="w-4 h-4" />
                Profile
              </NavLink>
              <NavLink to="/settings" className={navLinkClass}>
                <Settings className="w-4 h-4" />
                Settings
              </NavLink>
            </>
          )}
        </nav>

        {/* Right controls */}
        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMute}
            className="btn-ghost p-2 rounded-xl"
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
            title={settings.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {settings.muted ? (
              <VolumeX className="w-4 h-4 text-arcade-coral" />
            ) : (
              <Volume2 className="w-4 h-4 text-arcade-yellow" />
            )}
          </button>

          {firebaseUser ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-arcade-violet border-2 border-arcade-ink hover:bg-arcade-plum transition"
              >
                {profile?.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    className="w-7 h-7 rounded-full object-cover border-2 border-arcade-yellow"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-arcade-orange to-arcade-pink border-2 border-arcade-ink flex items-center justify-center text-xs font-black">
                    {(profile?.displayName || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="font-heading font-bold text-xs max-w-[110px] truncate">
                  {profile?.displayName || 'Player'}
                </span>
                {isGuest && (
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md bg-arcade-orange text-arcade-ink">
                    Guest
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost px-3 py-2 text-xs rounded-xl"
                aria-label="Log out"
              >
                <LogOut className="w-3.5 h-3.5" />
                Exit
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn-primary px-4 py-2 text-sm rounded-xl">
              <Sparkles className="w-4 h-4" />
              Play Now
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            className="btn-ghost p-2 rounded-xl"
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {settings.muted ? (
              <VolumeX className="w-4 h-4 text-arcade-coral" />
            ) : (
              <Volume2 className="w-4 h-4 text-arcade-yellow" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="btn-ghost p-2 rounded-xl"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t-2 border-arcade-ink bg-arcade-violet/98 px-4 py-4 space-y-2 shadow-xl">
          <NavLink
            to="/game"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-3 rounded-2xl font-heading font-bold border-2 ${
                isActive
                  ? 'bg-arcade-yellow text-arcade-ink border-arcade-ink'
                  : 'bg-arcade-purple/60 text-arcade-cream border-white/10'
              }`
            }
          >
            <Gamepad2 className="w-5 h-5" />
            Play Arena
          </NavLink>

          {firebaseUser ? (
            <>
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-3 rounded-2xl font-heading font-bold border-2 ${
                    isActive
                      ? 'bg-arcade-yellow text-arcade-ink border-arcade-ink'
                      : 'bg-arcade-purple/60 text-arcade-cream border-white/10'
                  }`
                }
              >
                <User className="w-5 h-5" />
                Profile {isGuest ? '(Guest)' : ''}
              </NavLink>

              <NavLink
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-3 rounded-2xl font-heading font-bold border-2 ${
                    isActive
                      ? 'bg-arcade-yellow text-arcade-ink border-arcade-ink'
                      : 'bg-arcade-purple/60 text-arcade-cream border-white/10'
                  }`
                }
              >
                <Settings className="w-5 h-5" />
                Settings
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full btn-secondary py-3 text-sm mt-2"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full btn-primary py-3 text-sm mt-2"
            >
              <Sparkles className="w-4 h-4" />
              Enter Ring
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
