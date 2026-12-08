import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  LogOut,
  User,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ExternalLink,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { googleClientId } from '../lib/firebase';
import { ThemeSelector } from './ThemeSelector';

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string; select_by?: string }) => void;
    ux_mode?: 'popup' | 'redirect';
    use_fedcm_for_prompt?: boolean;
    use_fedcm_for_button?: boolean;
    context?: 'signin' | 'signup' | 'use';
    auto_select?: boolean;
    itp_support?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      logo_alignment?: 'left' | 'center';
      width?: number | string;
      locale?: string;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const {
    user,
    signInWithGoogle,
    signInWithGoogleCredential,
    signInAsDemoUser,
    signOut,
    signingIn,
    authError,
    authErrorCode,
    clearAuthError,
    reportAuthError,
    isDemoUser,
  } = useAuth();
  const { theme } = useTheme();

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [gisReady, setGisReady] = useState(false);

  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  const isInAppWebView =
    typeof navigator !== 'undefined' &&
    /FBAN|FBAV|Instagram|Line|MicroMessenger|;\s*wv\)/i.test(navigator.userAgent);

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  useEffect(() => {
    if (isOpen) {
      clearAuthError();
    }
  }, [isOpen, clearAuthError]);

  // Mount Google Identity Services button (bypasses cross-origin /__/auth/handler on mobile)
  useEffect(() => {
    if (!isOpen || !googleClientId) {
      setGisReady(false);
      return;
    }
    if (user && !isDemoUser) return;

    let cancelled = false;
    let pollTimer: number | undefined;

    const tryInitGis = () => {
      if (cancelled) return false;
      const gsiId = window.google?.accounts?.id;
      const container = googleBtnRef.current;
      if (!gsiId || !container) return false;

      try {
        gsiId.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          use_fedcm_for_prompt: true,
          use_fedcm_for_button: true,
          itp_support: true,
          context: 'signin',
          callback: async (response) => {
            if (response?.credential) {
              const res = await signInWithGoogleCredential(response.credential);
              if (res.success) {
                onClose();
              }
            } else {
              reportAuthError('Google kimlik doğrulama yanıtı alınamadı. Lütfen tekrar deneyin.');
            }
          },
        });

        container.innerHTML = '';
        const btnWidth = Math.min(320, Math.max(240, container.clientWidth || 300));
        gsiId.renderButton(container, {
          type: 'standard',
          theme: theme === 'light' ? 'outline' : 'filled_black',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          width: btnWidth,
          locale: 'tr',
        });
        setGisReady(true);
        return true;
      } catch (err) {
        console.warn('GIS init failed:', err);
        setGisReady(false);
        return false;
      }
    };

    if (!tryInitGis()) {
      let attempts = 0;
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (tryInitGis() || attempts >= 25) {
          if (pollTimer) window.clearInterval(pollTimer);
        }
      }, 150);
    }

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [isOpen, user, isDemoUser, theme, signInWithGoogleCredential, onClose, reportAuthError]);

  if (!isOpen) return null;

  const handlePopupGoogleLogin = async () => {
    const result = await signInWithGoogle();
    if (result.success) {
      onClose();
    }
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

        {/* In-App WebView warning (Instagram/WhatsApp/Facebook browsers block Google OAuth) */}
        {isInAppWebView && !user && (
          <div className="mt-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 text-xs space-y-2">
            <div className="flex items-start gap-2">
              <Smartphone className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="leading-relaxed">
                Uygulama içi tarayıcıdasınız. Google güvenliği nedeniyle giriş için bağlantıyı Chrome veya Safari tarayıcısında açmanız gerekebilir.
              </p>
            </div>
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-semibold text-[11px] hover:bg-amber-700 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Tarayıcıda Aç</span>
            </a>
          </div>
        )}

        {/* Inline Auth Error Alert */}
        {authError && (
          <div className="mt-4 p-3 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 text-xs space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <p className="leading-relaxed">{authError}</p>
            </div>
            {(authErrorCode === 'auth/popup-blocked' || isInIframe || isMobile) && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-semibold text-[11px] hover:bg-red-700 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Uygulamayı Yeni Sekmede Aç</span>
              </a>
            )}
          </div>
        )}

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
                {isDemoUser ? (
                  <span className="inline-block mt-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                    Örnek Demo Hesabı
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Google Hesabı</span>
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              {isDemoUser
                ? 'Demo modundasınız. Verilerinizi kalıcı olarak Google hesabınızla senkronize etmek için Google ile bağlanabilirsiniz.'
                : 'Google hesabınızla giriş yaptınız. Tariflerinize beğeni verebilir, puanlayabilir, yorum yazabilir ve tüm cihazlardan listelerinize erişebilirsiniz.'}
            </p>

            {/* Upgrade from Demo to Google directly */}
            {isDemoUser && (
              <div className="space-y-2">
                {googleClientId && (
                  <div className={gisReady ? 'flex justify-center' : 'hidden'}>
                    <div ref={googleBtnRef} className="w-full flex justify-center min-h-[40px]" />
                  </div>
                )}

                {(!isMobile || !gisReady) && (
                  <button
                    onClick={handlePopupGoogleLogin}
                    disabled={signingIn}
                    className="w-full py-2.5 px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 font-semibold text-xs text-stone-800 dark:text-stone-200 flex items-center justify-center gap-2.5 shadow-xs transition cursor-pointer disabled:opacity-60"
                  >
                    {signingIn ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                        <span>Google'a bağlanılıyor...</span>
                      </>
                    ) : (
                      <>
                        <GoogleIcon />
                        <span>Google Hesabı ile Bağlan</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* 3-Option Theme Switcher in Profile */}
            <div className="pt-1 pb-1">
              <ThemeSelector compact={false} />
            </div>

            <button
              onClick={handleSignOut}
              disabled={signingIn}
              className="w-full py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 font-semibold text-xs hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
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

            {/* Google Identity Services Direct Sign-in (Mobile-first, avoids cross-origin /__/auth/handler errors) */}
            <div className="space-y-2.5">
              {googleClientId && (
                <div className={gisReady ? 'flex flex-col items-center gap-1.5' : 'hidden'}>
                  <div ref={googleBtnRef} className="w-full flex justify-center min-h-[42px]" />
                  {signingIn && (
                    <div className="flex items-center gap-1.5 text-[11px] text-orange-600 dark:text-orange-400 font-medium">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Oturum açılıyor...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Standard Firebase Popup Button (Primary on Desktop / Fallback on Mobile) */}
              {(!isMobile || !gisReady) && (
                <button
                  onClick={handlePopupGoogleLogin}
                  disabled={signingIn}
                  className="w-full py-2.5 px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 font-semibold text-xs text-stone-800 dark:text-stone-200 flex items-center justify-center gap-2.5 shadow-xs transition cursor-pointer active:scale-98 disabled:opacity-60 disabled:cursor-wait"
                >
                  {signingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                      <span>Google'a bağlanılıyor...</span>
                    </>
                  ) : (
                    <>
                      <GoogleIcon />
                      <span>{gisReady ? 'Tarayıcı Penceresi ile Google Girişi' : 'Google ile Giriş Yap'}</span>
                    </>
                  )}
                </button>
              )}

              {isMobile && gisReady && (
                <button
                  type="button"
                  onClick={handlePopupGoogleLogin}
                  disabled={signingIn}
                  className="w-full text-center text-[11px] text-stone-500 dark:text-stone-400 hover:text-orange-600 dark:hover:text-orange-400 underline-offset-2 hover:underline transition cursor-pointer py-1"
                >
                  Alternatif pencere ile giriş yap
                </button>
              )}
            </div>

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
                  disabled={signingIn}
                  className="p-2.5 rounded-xl bg-orange-50 dark:bg-stone-800 hover:bg-orange-100 dark:hover:bg-stone-700 text-orange-800 dark:text-orange-300 text-xs font-semibold text-center transition cursor-pointer border border-transparent dark:border-stone-700 disabled:opacity-50"
                >
                  👩‍🍳 Selin Şef
                </button>
                <button
                  onClick={() => handleDemoLogin('Kaan Demir (Lezzet Avcısı)')}
                  disabled={signingIn}
                  className="p-2.5 rounded-xl bg-orange-50 dark:bg-stone-800 hover:bg-orange-100 dark:hover:bg-stone-700 text-orange-800 dark:text-orange-300 text-xs font-semibold text-center transition cursor-pointer border border-transparent dark:border-stone-700 disabled:opacity-50"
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

function GoogleIcon() {
  return (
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
  );
}
