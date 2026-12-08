import React, { useState } from 'react';
import { X, LogIn, LogOut, User, Sparkles, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeSelector } from './ThemeSelector';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { user, signInWithGoogle, signInAsDemoUser, signOut, loading, isDemoUser } = useAuth();

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
    onClose();
  };

  const handleDemoLogin = async (name: string) => {
    await signInAsDemoUser(name);
    onClose();
  };

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-sm bg-white dark:bg-stone-900 rounded-3xl p-6 shadow-2xl border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {user ? 'Kullanıcı Hesabı' : 'Giriş Yap'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          /* User Profile View */
          <div className="py-4 space-y-4">
            <div className="flex items-center gap-3 p-3 bg-stone-50 dark:bg-stone-800 rounded-2xl border border-stone-200 dark:border-stone-700">
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover ring-2 ring-orange-500/20"
              />
              <div className="flex-1 truncate">
                <div className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">{user.displayName}</div>
                <div className="text-xs text-stone-500 dark:text-stone-400 truncate">{user.email || 'Tariffci Gurmesi'}</div>
                {isDemoUser && (
                  <span className="inline-block mt-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                    Örnek Demo Hesabı
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              Giriş yaptınız. Tariflere beğeni verebilir, 1-5 arası yıldız puanlayabilir, yorum yazabilir ve özel listelerinize kaydedebilirsiniz.
            </p>

            {/* 3-Option Theme Switcher in Profile */}
            <div className="pt-1 pb-1">
              <ThemeSelector compact={false} />
            </div>

            <button
              onClick={handleSignOut}
              className="w-full py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 font-semibold text-xs hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        ) : (
          /* Login Form */
          <div className="py-4 space-y-4">
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              Tariffci'ye giriş yaparak tariflerinize puan verebilir, yorum yapabilir ve özel istek listeleri hazırlayabilirsiniz.
            </p>

            {/* 3-Option Theme Switcher in Login */}
            <div className="pt-1 pb-1">
              <ThemeSelector compact={false} />
            </div>

            {/* Google Sign-in button */}
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 font-semibold text-xs text-stone-800 dark:text-stone-200 flex items-center justify-center gap-2.5 shadow-xs transition cursor-pointer active:scale-98"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google ile Giriş Yap</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-stone-200 dark:border-stone-800 w-full" />
              <span className="bg-white dark:bg-stone-900 px-2 text-[11px] text-stone-400 uppercase font-medium">veya</span>
            </div>

            {/* Quick Demo Login */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">Hızlı Test &amp; Misafir Girişi</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleDemoLogin('Selin Yılmaz (Gurme)')}
                  className="p-2.5 rounded-xl bg-orange-50 dark:bg-stone-800 hover:bg-orange-100 dark:hover:bg-stone-700 text-orange-800 dark:text-orange-300 text-xs font-semibold text-center transition cursor-pointer border border-transparent dark:border-stone-700"
                >
                  👩‍🍳 Selin Şef
                </button>
                <button
                  onClick={() => handleDemoLogin('Kaan Demir (Lezzet Avcısı)')}
                  className="p-2.5 rounded-xl bg-orange-50 dark:bg-stone-800 hover:bg-orange-100 dark:hover:bg-stone-700 text-orange-800 dark:text-orange-300 text-xs font-semibold text-center transition cursor-pointer border border-transparent dark:border-stone-700"
                >
                  👨‍🍳 Kaan Demir
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
