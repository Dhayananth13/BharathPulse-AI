import React, { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, Volume2, VolumeX, Search, Moon, Sun } from 'lucide-react';
import { auth, loginWithGoogle, logoutUser, onAuthStateChanged } from '../lib/firebase';
import type { User } from 'firebase/auth';
import { soundFx } from '../lib/soundFx';

export type AppTab = 'landing' | 'citizen' | 'cyber' | 'dashboard' | 'risk';

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onOpenCommandPalette?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenCommandPalette,
  soundEnabled: externalSoundEnabled,
  onToggleSound: externalToggleSound,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [localSound, setLocalSound] = useState(() => soundFx.isEnabled());

  const [menuOpen, setMenuOpen] = useState(false);
  const islandRef = useRef<HTMLDivElement>(null);

  const isSoundActive = externalSoundEnabled !== undefined ? externalSoundEnabled : localSound;

  const handleToggleSound = () => {
    if (externalToggleSound) {
      externalToggleSound();
    } else {
      const next = soundFx.toggle();
      setLocalSound(next);
    }
  };

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.warn('Login dismissed or failed', err);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error('Logout error', err);
    }
  };

  // Loose header text would run into the page once it scrolls underneath
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the small-screen menu on Escape or a tap outside it
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (!islandRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen]);

  const navItems: { id: AppTab; label: string; hint: string }[] = [
    { id: 'landing', label: 'Overview', hint: 'Home' },
    { id: 'citizen', label: 'Citizen voice', hint: 'Report a problem' },
    { id: 'cyber', label: 'Link checker', hint: 'Scan a link' },
    { id: 'dashboard', label: 'Command center', hint: 'Map and queue' },
    { id: 'risk', label: 'Risk', hint: 'Forecast' },
  ];

  const go = (id: AppTab) => {
    setActiveTab(id);
    setMenuOpen(false);
    soundFx.playSignalReceived();
  };

  const current = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  const authButton = currentUser ? (
    <span className="inline-flex items-center gap-2">
      {currentUser.photoURL ? (
        <img
          src={currentUser.photoURL}
          alt={currentUser.displayName || 'User'}
          className="w-7 h-7 rounded-full object-cover"
        />
      ) : (
        <span className="w-7 h-7 rounded-full bg-indigo-600 text-white grid place-items-center text-xs">
          {currentUser.displayName ? currentUser.displayName[0] : 'U'}
        </span>
      )}
      <button type="button" onClick={handleSignOut} title="Sign out" aria-label="Sign out" className="p-1.5">
        <LogOut className="w-4 h-4" />
      </button>
    </span>
  ) : (
    <button type="button" onClick={handleSignIn} className="bp-btn bp-btn-cta">
      <LogIn className="w-3.5 h-3.5" />
      Sign in
    </button>
  );

  return (
    <header className={`bp-hdr ${scrolled ? 'scrolled' : ''}`}>
      <div className="bp-hdr-side">
        <button type="button" className="bp-logo bp-fade" onClick={() => setActiveTab('landing')}>
          <span className="bp-orb w-[26px] h-[26px]" />
          BharatPulse
        </button>
      </div>

      <div className="bp-island" ref={islandRef}>
        <div className="bp-island-bar">
          <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="bp-island-link"
                aria-current={activeTab === item.id ? 'page' : undefined}
                onClick={() => go(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="lg:hidden flex items-center gap-2.5 pl-2 text-[15px] mr-auto"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="bp-orb w-[24px] h-[24px]" />
            {current.label}
          </button>

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="bp-island-ico"
              title="Command palette (Cmd+K)"
              aria-label="Open command palette"
            >
              <Search className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleSound}
            className="bp-island-ico"
            title={isSoundActive ? 'Mute Sound' : 'Enable Sound'}
            aria-label={isSoundActive ? 'Mute sound' : 'Turn sound on'}
          >
            {isSoundActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          {onToggleDarkMode && (
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="bp-island-ico"
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            className="bp-burger lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="bp-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <i />
            <i />
          </button>
        </div>

        <div id="bp-menu" className={`bp-island-panel lg:hidden ${menuOpen ? 'open' : ''}`}>
          <div>
            <nav aria-label="Main">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="bp-island-item"
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  onClick={() => go(item.id)}
                >
                  {item.label}
                  <small>{item.hint}</small>
                </button>
              ))}
            </nav>
            <div className="flex items-center justify-between gap-3 px-4 py-4 border-t border-white/10 text-[13px]">
              <span className="flex gap-4">
                <a href="tel:112">112 Emergency</a>
                <a href="tel:1930">1930 Cyber</a>
              </span>
              <span className="[&_.bp-btn]:min-h-9 [&_.bp-btn]:px-4 [&_.bp-btn]:bg-white [&_.bp-btn]:text-[#111]">{authButton}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bp-hdr-side end">
        <span className="bp-fade hidden xl:flex gap-4 text-[13px] text-slate-600">
          <a href="tel:112" className="hover:text-slate-900">112 Emergency</a>
          <a href="tel:1930" className="hover:text-slate-900">1930 Cyber</a>
        </span>
        {authButton}
      </div>
    </header>
  );
};
