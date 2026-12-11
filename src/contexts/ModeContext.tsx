/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type Mode = 'light' | 'dark';
const STORAGE_KEY = 'moneyestate-mode';

interface ModeValue {
  mode: Mode;
  /** Pass the click point so the dark/light change can grow out of the toggle. */
  toggleMode: (origin?: { x: number; y: number }) => void;
}

const ModeContext = createContext<ModeValue | null>(null);

function currentMode(): Mode {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>(currentMode);

  const toggleMode = useCallback((origin?: { x: number; y: number }) => {
    const root = document.documentElement;
    const next: Mode = currentMode() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.classList.toggle('dark', next === 'dark');
      setModeState(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage unavailable */
      }
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition !== 'function') {
      root.classList.add('mode-fade');
      apply();
      window.setTimeout(() => root.classList.remove('mode-fade'), 450);
      return;
    }
    if (reduced) {
      apply();
      return;
    }

    const x = origin?.x ?? window.innerWidth - 40;
    const y = origin?.y ?? 36;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => undefined);
  }, []);

  const value = useMemo(() => ({ mode, toggleMode }), [mode, toggleMode]);
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useMode(): ModeValue {
  const ctx = useContext(ModeContext);
  if (!ctx) throw new Error('useMode must be used inside ModeProvider');
  return ctx;
}
