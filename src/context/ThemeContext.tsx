import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppTheme = 'light' | 'dark' | 'grey';

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'tariffci_theme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as AppTheme | null;
    if (saved === 'light' || saved === 'dark' || saved === 'grey') {
      return saved;
    }
    // Check system preference
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    localStorage.setItem(STORAGE_KEY, newTheme);
  };

  useEffect(() => {
    const root = document.documentElement;

    // Remove existing theme classes
    root.classList.remove('light', 'dark', 'theme-light', 'theme-dark', 'theme-grey');

    // Add appropriate classes and sync root/body backgrounds for edge-to-edge overscroll
    if (theme === 'dark') {
      root.classList.add('dark', 'theme-dark');
      root.setAttribute('data-theme', 'dark');
      root.style.colorScheme = 'dark';
      root.style.backgroundColor = '#09090b';
      document.body.style.backgroundColor = '#09090b';
    } else if (theme === 'grey') {
      root.classList.add('dark', 'theme-grey'); // dark helps with generic dark utilities
      root.setAttribute('data-theme', 'grey');
      root.style.colorScheme = 'dark';
      root.style.backgroundColor = '#334155';
      document.body.style.backgroundColor = '#334155';
    } else {
      root.classList.add('theme-light');
      root.setAttribute('data-theme', 'light');
      root.style.colorScheme = 'light';
      root.style.backgroundColor = '#fafaf9';
      document.body.style.backgroundColor = '#fafaf9';
    }

    // Update meta theme-color for mobile address bar / PWA status bar
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      if (theme === 'dark') metaThemeColor.setAttribute('content', '#121215');
      else if (theme === 'grey') metaThemeColor.setAttribute('content', '#3b4759');
      else metaThemeColor.setAttribute('content', '#ea580c');
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
