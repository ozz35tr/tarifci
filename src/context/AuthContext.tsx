import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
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
  error?: string;
  errorCode?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: User | null;
  loading: boolean;
  signingIn: boolean;
  authReady: boolean;
  authError: string | null;
  authErrorCode: string | null;
  clearAuthError: () => void;
  reportAuthError: (message: string, code?: string) => void;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithGoogleCredential: (idToken: string) => Promise<AuthActionResult>;
  signInAsDemoUser: (name?: string) => Promise<void>;
  signOut: () => Promise<void>;
  isDemoUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_DEMO_KEY = 'tarifbox_demo_user';

function getTurkishAuthErrorMessage(code?: string, rawMessage?: string): string {
  if (rawMessage && rawMessage.toLowerCase().includes('requested action is invalid')) {
    return 'Mobil tarayıcı çerez/oturum kısıtlaması nedeniyle açılır pencere doğrulaması tamamlanamadı. Lütfen aşağıdaki doğrudan Google Giriş butonunu kullanın veya uygulamayı Chrome/Safari üzerinde açın.';
  }

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google giriş penceresi tamamlanmadan kapatıldı. Giriş yapmak için tekrar deneyin.';
    case 'auth/cancelled-popup-request':
      return 'Giriş penceresi isteği yenilendi. Lütfen tekrar deneyin.';
    case 'auth/popup-blocked':
      return 'Tarayıcınız Google açılır penceresini (popup) engelledi. Doğrudan Google butonunu kullanabilir veya açılır pencerelere izin verebilirsiniz.';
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
    case 'auth/invalid-credential':
      return 'Google kimlik doğrulama bilgisi geçersiz veya süresi dolmuş. Lütfen tekrar deneyin.';
    case 'auth/internal-error':
      return 'Tarayıcı güvenlik/çerez kısıtlaması nedeniyle giriş tamamlanamadı. Doğrudan Google butonunu deneyebilirsiniz.';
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

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const reportAuthError = useCallback((message: string, code?: string) => {
    setAuthError(message);
    setAuthErrorCode(code || null);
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

    getRedirectResult(auth).catch((err) => {
      if (err?.code && err.code !== 'auth/no-auth-event') {
        console.warn('Redirect result error:', err);
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!isMounted) return;
      setFirebaseUser(currentUser);

      if (currentUser) {
        setIsDemoUser(false);
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
        setAuthError(null);
        setAuthErrorCode(null);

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

  const signInWithGoogleCredential = useCallback(async (idToken: string): Promise<AuthActionResult> => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);

    try {
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(auth, credential);
      if (userCredential.user) {
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
        setIsDemoUser(false);
        setFirebaseUser(userCredential.user);
        const profile = await syncUserProfileToFirestore(userCredential.user);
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
      console.error('Google credential sign-in failed:', code, error);
      const message = getTurkishAuthErrorMessage(code, rawMsg);
      setAuthError(message);
      setAuthErrorCode(code || null);
      return { success: false, error: message, errorCode: code };
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);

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
      console.error('Google Sign-in failed:', code, error);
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
    localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
    setUser(null);
    setIsDemoUser(false);
    setFirebaseUser(null);

    // Clear Google One Tap auto-select state if loaded
    try {
      const gsi = (window as unknown as { google?: { accounts?: { id?: { disableAutoSelect?: () => void } } } }).google;
      gsi?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // ignore
    }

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
        clearAuthError,
        reportAuthError,
        signInWithGoogle,
        signInWithGoogleCredential,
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
