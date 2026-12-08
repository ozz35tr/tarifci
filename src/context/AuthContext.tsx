import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile } from '../types/recipe';

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInAsDemoUser: (name?: string) => Promise<void>;
  signOut: () => Promise<void>;
  isDemoUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_DEMO_KEY = 'tarifbox_demo_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoUser, setIsDemoUser] = useState(false);

  useEffect(() => {
    // Check if there's a stored demo user first
    const storedDemo = localStorage.getItem(LOCAL_STORAGE_DEMO_KEY);
    if (storedDemo) {
      try {
        const parsed = JSON.parse(storedDemo);
        setUser(parsed);
        setIsDemoUser(true);
        setLoading(false);
      } catch {
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
      }
    }

    // Subscribe to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFirebaseUser(currentUser);
      if (currentUser) {
        setIsDemoUser(false);
        localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
        // Sync user to Firestore
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userSnap = await getDoc(userDocRef);

          if (!userSnap.exists()) {
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              displayName: currentUser.displayName || 'Gurme Kullanıcı',
              email: currentUser.email || '',
              photoURL: currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`,
              bio: 'Yemek ve tarif meraklısı',
              createdAt: new Date().toISOString(),
            };
            await setDoc(userDocRef, newProfile);
            setUser(newProfile);
          } else {
            setUser(userSnap.data() as UserProfile);
          }
        } catch (err) {
          console.warn('Could not sync user with Firestore, using fallback profile:', err);
          setUser({
            uid: currentUser.uid,
            displayName: currentUser.displayName || 'Gurme Kullanıcı',
            email: currentUser.email || '',
            photoURL: currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`,
            bio: 'Yemek ve tarif meraklısı',
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        if (!localStorage.getItem(LOCAL_STORAGE_DEMO_KEY)) {
          setUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign-in failed:', error);
      // Fallback: If popup was blocked by browser iframe, prompt demo sign-in
      const fallbackName = prompt('Google Girişi engellendiyse lütfen adınızı girerek hızlı giriş yapın:', 'Gezgin Gurme');
      if (fallbackName) {
        await signInAsDemoUser(fallbackName);
      }
    } finally {
      setLoading(false);
    }
  };

  const signInAsDemoUser = async (name: string = 'Zeynep Kaya') => {
    const demoProfile: UserProfile = {
      uid: 'demo-curator-' + Math.random().toString(36).substring(2, 8),
      displayName: name,
      email: `${name.toLowerCase().replace(/\s+/g, '')}@tariffci.com`,
      photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
      bio: 'Evde pratik ve lezzetli yemekleri keşfetmeyi seven bir lezzet avcısı.',
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(LOCAL_STORAGE_DEMO_KEY, JSON.stringify(demoProfile));
    setUser(demoProfile);
    setIsDemoUser(true);
  };

  const signOut = async () => {
    localStorage.removeItem(LOCAL_STORAGE_DEMO_KEY);
    setUser(null);
    setIsDemoUser(false);
    if (firebaseUser) {
      await firebaseSignOut(auth);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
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
