import React from 'react';
import { Sun, Moon, Palette } from 'lucide-react';
import { useTheme, AppTheme } from '../context/ThemeContext';

export const ThemeSelector: React.FC<{ compact?: boolean }> = ({ compact = true }) => {
  const { theme, setTheme } = useTheme();

  const themes: { id: AppTheme; label: string; icon: React.ReactNode; swatchClass: string }[] = [
    {
      id: 'light',
      label: 'Açık',
      icon: <Sun className="w-3.5 h-3.5 text-amber-500" />,
      swatchClass: 'bg-stone-100 border-stone-300 ring-1 ring-amber-400/40',
    },
    {
      id: 'dark',
      label: 'Koyu',
      icon: <Moon className="w-3.5 h-3.5 text-indigo-400" />,
      swatchClass: 'bg-black border-stone-700 ring-1 ring-white/20',
    },
    {
      id: 'grey',
      label: 'Gri',
      icon: <Palette className="w-3.5 h-3.5 text-slate-300" />,
      swatchClass: 'bg-slate-500 border-slate-300 ring-1 ring-slate-400/40',
    },
  ];

  if (!compact) {
    return (
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
          Uygulama Teması (3 Seçenek)
        </label>
        <div className="grid grid-cols-3 gap-2">
          {themes.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                theme === t.id
                  ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:bg-stone-200/60 dark:hover:bg-stone-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full border ${t.swatchClass}`} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center p-1 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200/80 dark:border-stone-700/80 shadow-2xs"
      role="radiogroup"
      aria-label="Tema Seçimi"
    >
      {themes.map((t) => {
        const isActive = theme === t.id;
        return (
          <button
            key={t.id}
            onClick={() => setTheme(t.id)}
            role="radio"
            aria-checked={isActive}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer select-none whitespace-nowrap ${
              isActive
                ? t.id === 'light'
                  ? 'bg-white text-stone-900 border border-stone-200 shadow-xs font-semibold'
                  : t.id === 'dark'
                  ? 'bg-black text-white border border-stone-700 shadow-xs font-semibold'
                  : 'bg-slate-700 text-white border border-slate-500 shadow-xs font-semibold'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
            title={`${t.label} Tema`}
          >
            <span className={`w-2 h-2 rounded-full border shrink-0 ${t.swatchClass}`} />
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
};
