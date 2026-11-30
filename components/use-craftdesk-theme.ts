'use client';

import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

export function useCraftDeskTheme() {
  const [theme, setTheme] = useState<ThemeMode>('light');

  useEffect(() => {
    const syncTheme = () => {
      const savedTheme = window.localStorage.getItem('craftdesk-theme');
      setTheme(savedTheme === 'dark' ? 'dark' : 'light');
    };

    syncTheme();
    window.addEventListener('storage', syncTheme);
    return () => window.removeEventListener('storage', syncTheme);
  }, []);

  const chooseTheme = (nextTheme: ThemeMode) => {
    window.localStorage.setItem('craftdesk-theme', nextTheme);
    setTheme(nextTheme);
  };

  return { theme, chooseTheme };
}
