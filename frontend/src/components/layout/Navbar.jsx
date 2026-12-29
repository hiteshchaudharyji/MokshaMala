import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Cloud,
  CloudOff,
  Palette,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { THEMES } from '../../constants/themes';
import { useAuth } from '../../context/AuthContext';
import { usePractice } from '../../context/PracticeContext';

export const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/counter', label: 'Counter' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/history', label: 'History' },
  { to: '/settings', label: 'Settings' },
];

export default function Navbar() {
  const { settings, syncState, updateSettings } = usePractice();
  const { isAuthenticated, user } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    if (!paletteOpen) return undefined;
    const onPointerDown = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setPaletteOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [paletteOpen]);

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md transition-[background-color,border-color] duration-300"
      style={{
        backgroundColor: 'var(--nav-bg)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand logo mark */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/mokshamala-logo.jpg"
            alt="MokshaMala logo"
            className="h-9 w-9 rounded-full border object-cover object-[50%_22%] sm:h-10 sm:w-10"
            style={{ borderColor: 'var(--border-gold)' }}
          />
          <span
            className="font-display text-2xl font-medium tracking-tight"
            style={{ color: 'var(--text)' }}
          >
            MokshaMala
          </span>
        </Link>

        {/* Desktop / Tablet horizontal nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className="rounded-lg px-3 py-1.5 text-sm transition-colors duration-150"
              style={({ isActive }) => ({
                color: isActive ? 'var(--text)' : 'var(--text-muted)',
                backgroundColor: isActive ? 'var(--surface-hover)' : 'transparent',
                fontWeight: isActive ? 500 : 400,
              })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Quiet utility toggles & account link */}
        <div className="flex shrink-0 items-center gap-1.5">
          {isAuthenticated && user ? (
            <Link
              to="/account"
              title={`Signed in as ${user.email}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: syncState === 'error' ? 'var(--danger)' : 'var(--border-gold)',
                backgroundColor: syncState === 'error' ? 'var(--danger-soft)' : 'var(--gold-soft)',
                color: syncState === 'error' ? 'var(--danger)' : 'var(--gold)',
              }}
            >
              {syncState === 'error' ? (
                <CloudOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              ) : (
                <Cloud className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              )}
              <span className="max-w-[82px] truncate sm:max-w-[120px]">
                {user.name?.split(' ')[0] || 'Account'}
              </span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:border-[var(--border-gold)] hover:text-[var(--gold)] sm:px-3"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              <User className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>Sign in</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            aria-label={settings.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={settings.soundEnabled ? 'Sound on' : 'Sound muted'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--surface-hover)]"
            style={{
              borderColor: 'var(--border)',
              color: settings.soundEnabled ? 'var(--gold)' : 'var(--text-muted)',
            }}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <VolumeX className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>

          {/* Multi-color background theme picker */}
          <div ref={pickerRef} className="relative">
            <button
              type="button"
              onClick={() => setPaletteOpen((o) => !o)}
              aria-label="Choose background color theme"
              aria-expanded={paletteOpen}
              aria-haspopup="menu"
              title="Background color theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: paletteOpen ? 'var(--border-gold)' : 'var(--border)',
                backgroundColor: paletteOpen ? 'var(--gold-soft)' : 'transparent',
                color: paletteOpen ? 'var(--gold)' : 'var(--text-secondary)',
              }}
            >
              <Palette className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <AnimatePresence>
              {paletteOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  role="menu"
                  aria-label="Color themes"
                  className="absolute right-0 mt-2 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border p-2 backdrop-blur-xl"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border-strong)',
                    boxShadow: 'var(--shadow-modal)',
                  }}
                >
                  <div
                    className="px-2.5 pb-1.5 pt-1 text-[11px] font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Background theme
                  </div>
                  <div className="space-y-0.5">
                    {THEMES.map((theme) => {
                      const active = settings.theme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            updateSettings({ theme: theme.id });
                            setPaletteOpen(false);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-hover)]"
                          style={{
                            backgroundColor: active ? 'var(--gold-soft)' : 'transparent',
                          }}
                        >
                          <span className="flex shrink-0 -space-x-1">
                            {theme.swatches.slice(0, 3).map((hex) => (
                              <span
                                key={hex}
                                className="h-4 w-4 rounded-full border"
                                style={{
                                  backgroundColor: hex,
                                  borderColor: 'rgba(255,255,255,0.2)',
                                }}
                              />
                            ))}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className="block truncate text-xs font-medium"
                              style={{ color: active ? 'var(--gold)' : 'var(--text)' }}
                            >
                              {theme.name}
                            </span>
                          </span>
                          {active && (
                            <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--gold)' }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
