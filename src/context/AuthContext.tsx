import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  signInWithPopup,
  signInWithRedirect,
  browserPopupRedirectResolver,
  getRedirectResult,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { UserProfile } from '../types/recipe';

export interface AuthActionResult {
  success: boolean;
  redirecting?: boolean;
  error?: string;
  errorCode?: string;
}

export type GoogleSignInMode = 'auto' | 'popup' | 'redirect';

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: User | null;
  loading: boolean;
  signingIn: boolean;
  authReady: boolean;
  authError: string | null;
  authErrorCode: string | null;
  redirectFailed: boolean;
  clearAuthError: () => void;
  signInWithGoogle: (mode?: GoogleSignInMode) => Promise<AuthActionResult>;
  signInAsDemoUser: (name?: string) => Promise<void>;
  signOut: () => Promise<void>;
  isDemoUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_DEMO_KEY = 'tarifbox_demo_user';
const REDIRECT_PENDING_KEY = 'tariffci_auth_redirect_pending';

function detectMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function detectInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  return window.self !== window.top;
}

function getTurkishAuthErrorMessage(code?: string, rawMessage?: string): string {
  if (rawMessage && rawMessage.toLowerCase().includes('requested action is invalid')) {
    return 'Mobil tarayıcı pencere/çerez kısıtlaması nedeniyle oturum doğrulaması tamamlanamadı. Lütfen diğer giriş yöntemini deneyin veya uygulamayı Chrome/Safari üzerinde yeni sekmede açın.';
  }

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google giriş penceresi tamamlanmadan kapatıldı. Giriş yapmak için tekrar deneyin.';
    case 'auth/cancelled-popup-request':
      return 'Giriş penceresi isteği yenilendi. Lütfen tekrar deneyin.';
    case 'auth/popup-blocked':
      return 'Tarayıcınız açılır pencereyi (popup) engelledi. Yönlendirme ile giriş yapabilir veya açılır pencerelere izin verebilirsiniz.';
    case 'auth/unauthorized-domain':
      return `Bu alan adı (${typeof window !== 'undefined' ? window.location.hostname : ''}) Firebase Auth yetkili alan adları listesinde bulunmuyor.`;
    case 'auth/operation-not-allowed':
      return 'Google ile giriş yöntemi Firebase projesinde henüz etkinleştirilmemiş.';
    case 'auth/network-request-failed':
      return 'Ağ bağlantısı hatası oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.';
    case 'auth/user-disabled':
      return 'Bu hesap yönetici tarafından devre dışı bırakılmış.';
    case 'auth/account-exists-with-different-credential':
      return 'Bu e-posta adresi farklı bir giriş yöntemiyle zaten kayıtlı.';
    case 'auth/internal-error':
      return 'Tarayıcı güvenlik/çerez kısıtlaması nedeniyle giriş tamamlanamadı. Alternatif yöntemi deneyebilirsiniz.';
    default:
      return 'Google ile giriş yapılırken bir sorun oluştu. Lütfen tekrar deneyin.';
  }
}

async function syncUserProfileToFirestore(currentUser: User): Promise<UserProfile> {
  const safeDisplayName = (currentUser.displayName || 'Gurme Kullanıcı').trim().slice(0, 100);
  const safePhotoURL = (
    currentUser.photoURL ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.uid)}`
  ).slice(0, 1024);

  const clientProfile: UserProfile = {
    uid: currentUser.uid,
    displayName: safeDisplayName,
    email: currentUser.email || '',
    photoURL: safePhotoURL,
    bio: 'Yemek ve tarif meraklısı',
    createdAt: new Date().toISOString(),
  };

  try {
    const userDocRef = doc(db, 'users', currentUser.uid);
    const userSnap = await getDoc(userDocRef);

    if (!userSnap.exists()) {
      await setDoc(userDocRef, {
        uid: clientProfile.uid,
        displayName: clientProfile.displayName,
        photoURL: clientProfile.photoURL,
        bio: clientProfile.bio,
        createdAt: clientProfile.createdAt,
      });
      return clientProfile;
    }

    const existing = userSnap.data() as Partial<UserProfile>;
    return {
      uid: currentUser.uid,
      displayName: existing.displayName || safeDisplayName,
      email: currentUser.email || existing.email || '',
      photoURL: currentUser.photoURL || existing.photoURL || safePhotoURL,
      bio: existing.bio || 'Yemek ve tarif meraklısı',
      createdAt: existing.createdAt || clientProfile.createdAt,
    };
  } catch (err) {
    console.warn('Could not sync user profile with Firestore, using Auth profile:', err);
    return clientProfile;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [isDemoUser, setIsDemoUser] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [redirectFailed, setRedirectFailed] = useState(false);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
    setRedirectFailed(false);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const storedDemo = localStorage.getItem(LOCAL_STORAGE_DEMO_KEY);
    if (storedDemo) {
      try {
        const parsed = JSON.parse(storedDemo) as UserProfile;
        if (parsed?.uid) {
          setUser(parsed);
          setIsDemoUser(true);
        }
      } catch {
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
      }
    }

    const wasRedirectPending = sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';

    // Handle redirect return (crucial for mobile Google Sign-In)
    getRedirectResult(auth, browserPopupRedirectResolver)
      .then(async (result) => {
        if (!isMounted) return;
        sessionStorage.removeItem(REDIRECT_PENDING_KEY);

        if (result?.user) {
          localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
          setIsDemoUser(false);
          setFirebaseUser(result.user);
          setAuthError(null);
          setAuthErrorCode(null);
          setRedirectFailed(false);
          const profile = await syncUserProfileToFirestore(result.user);
          if (isMounted) {
            setUser(profile);
          }
        } else if (wasRedirectPending && !auth.currentUser) {
          // Mobile browser privacy / ITP dropped third-party session storage during redirect
          setAuthError(
            'Mobil tarayıcınızın çerez/gizlilik koruması yönlendirme oturumunu engelledi. Lütfen aşağıdaki "Açılır Pencere ile Giriş" seçeneğini deneyin veya tarayıcıda üçüncü taraf çerezlerine izin verin.'
          );
          setAuthErrorCode('auth/redirect-blocked');
          setRedirectFailed(true);
        }
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        sessionStorage.removeItem(REDIRECT_PENDING_KEY);
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : undefined;
        if (code && code !== 'auth/no-auth-event') {
          const rawMsg = error instanceof Error ? error.message : undefined;
          console.error('Redirect result error:', code, error);
          setAuthError(getTurkishAuthErrorMessage(code, rawMsg));
          setAuthErrorCode(code);
          setRedirectFailed(true);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!isMounted) return;
      setFirebaseUser(currentUser);

      if (currentUser) {
        sessionStorage.removeItem(REDIRECT_PENDING_KEY);
        setIsDemoUser(false);
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
        setAuthError(null);
        setAuthErrorCode(null);
        setRedirectFailed(false);

        const profile = await syncUserProfileToFirestore(currentUser);
        if (isMounted) {
          setUser(profile);
        }
      } else {
        const demoFallback = localStorage.getItem(LOCAL_STORAGE_DEMO_KEY);
        if (!demoFallback) {
          setUser(null);
          setIsDemoUser(false);
        }
      }

      if (isMounted) {
        setAuthReady(true);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (mode: GoogleSignInMode = 'auto'): Promise<AuthActionResult> => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    setRedirectFailed(false);

    const isMobile = detectMobileDevice();
    const isInIframe = detectInIframe();

    // On mobile top-level browsers / PWAs, redirect avoids broken popup window.opener / action-invalid errors.
    // Inside iframes or on desktop web, popup works cleanly.
    const useRedirect =
      mode === 'redirect' || (mode === 'auto' && isMobile && !isInIframe);

    if (useRedirect) {
      try {
        sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
        await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
        return { success: true, redirecting: true };
      } catch (error: unknown) {
        sessionStorage.removeItem(REDIRECT_PENDING_KEY);
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : undefined;
        const rawMsg = error instanceof Error ? error.message : undefined;
        console.error('Google Redirect Sign-in failed:', code, error);
        const message = getTurkishAuthErrorMessage(code, rawMsg);
        setAuthError(message);
        setAuthErrorCode(code || null);
        setSigningIn(false);
        return { success: false, error: message, errorCode: code };
      }
    }

    try {
      const credential = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      if (credential.user) {
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
        setIsDemoUser(false);
        setFirebaseUser(credential.user);
        const profile = await syncUserProfileToFirestore(credential.user);
        setUser(profile);
        return { success: true };
      }
      const fallbackError = 'Google oturum bilgisi alınamadı. Lütfen tekrar deneyin.';
      setAuthError(fallbackError);
      return { success: false, error: fallbackError };
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : undefined;
      const rawMsg = error instanceof Error ? error.message : undefined;
      console.error('Google Popup Sign-in failed:', code, error);
      const message = getTurkishAuthErrorMessage(code, rawMsg);
      setAuthError(message);
      setAuthErrorCode(code || null);
      return { success: false, error: message, errorCode: code };
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInAsDemoUser = async (name: string = 'Zeynep Kaya') => {
    setAuthError(null);
    setAuthErrorCode(null);
    setRedirectFailed(false);

    if (auth.currentUser) {
      try {
        await firebaseSignOut(auth);
      } catch (err) {
        console.warn('Error signing out previous Firebase session before demo login:', err);
      }
    }

    const demoProfile: UserProfile = {
      uid: 'demo-curator-' + Math.random().toString(36).substring(2, 8),
      displayName: name,
      email: `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}@tariffci.com`,
      photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
      bio: 'Evde pratik ve lezzetli yemekleri keşfetmeyi seven bir lezzet avcısı.',
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(LOCAL_STORAGE_DEMO_KEY, JSON.stringify(demoProfile));
    setFirebaseUser(null);
    setUser(demoProfile);
    setIsDemoUser(true);
  };

  const signOut = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    setRedirectFailed(false);
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
    setUser(null);
    setIsDemoUser(false);
    setFirebaseUser(null);

    if (auth.currentUser) {
      try {
        await firebaseSignOut(auth);
      } catch (err) {
        console.warn('Firebase signOut error:', err);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading: !authReady || signingIn,
        signingIn,
        authReady,
        authError,
        authErrorCode,
        redirectFailed,
        clearAuthError,
        signInWithGoogle,
        signInAsDemoUser,
        signOut,
        isDemoUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
