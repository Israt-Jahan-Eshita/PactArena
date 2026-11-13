'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark');
  const [mounted, setMounted] = useState(false);

  const applyThemeToDOM = (t: Theme, animate = false) => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (animate) {
        root.classList.add('theme-transitioning');
        window.setTimeout(() => {
          root.classList.remove('theme-transitioning');
        }, 650);
      }
      root.setAttribute('data-theme', t);
      if (t === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('pactarena_theme') as Theme | null;
    const initialTheme = savedTheme === 'light' ? 'light' : 'dark';
    setThemeState(initialTheme);
    applyThemeToDOM(initialTheme, false);
    setMounted(true);
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('pactarena_theme', newTheme);
    applyThemeToDOM(newTheme, true);
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
