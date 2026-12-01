import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  type User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { apiUrls } from '../api/config';

interface AppUser extends User {
  isGuest?: boolean;
}

interface AuthContextType {
  currentUser: AppUser | null;
  loading: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<any>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  continueAsGuest: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/** Each guest gets a private, random id (e.g. "guest_3f2a…") so guests never see each other's history. */
function newGuestUid(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `guest_${crypto.randomUUID()}`;
    }
  } catch { }
  return `guest_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/** Read the saved guest; older builds stored the shared uid "guest" — give it a private one. */
function loadSavedGuest(): AppUser | null {
  try {
    const saved = localStorage.getItem('mindpulse_guest');
    if (!saved) return null;
    const guest = JSON.parse(saved) as AppUser;
    if (!guest.uid || guest.uid === 'guest') {
      const migrated = { ...guest, uid: newGuestUid() } as AppUser;
      localStorage.setItem('mindpulse_guest', JSON.stringify(migrated));
      return migrated;
    }
    return guest;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => loadSavedGuest());
  const [loading, setLoading] = useState(true);

  const syncUserToDatabase = async (user: AppUser) => {
    try {
      const payload = {
        firebase_uid: user.uid,
        email: user.email,
        display_name: user.displayName,
        photo_url: user.photoURL || null,
        auth_provider: user.isGuest
          ? 'guest'
          : user.providerData?.[0]?.providerId === 'google.com'
          ? 'google'
          : 'email',
        is_guest: user.isGuest || false,
      };
      const urls = apiUrls('/chat/user/sync');
      for (const url of urls) {
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (res.ok) return;
        } catch {
          // try next candidate (dev-only local Flask fallback)
        }
      }
    } catch (err) {
      console.warn('User sync failed (non-critical):', err);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      // If there's an existing guest session, keep it unless a real user logs in
      if (!user) {
        try {
          const parsedGuest = loadSavedGuest();
          if (parsedGuest) {
            setCurrentUser(parsedGuest);
            await syncUserToDatabase(parsedGuest);
            setLoading(false);
            return;
          }
        } catch { }
      }
      setCurrentUser(user as AppUser);
      if (user) {
        await syncUserToDatabase(user as AppUser);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

const signInWithEmail = (email: string, pass: string) => {
  return signInWithEmailAndPassword(auth, email, pass);
};

const signUpWithEmail = async (email: string, pass: string, name: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  if (userCredential.user) {
    await updateProfile(userCredential.user, { displayName: name });
  }
  return userCredential;
};

const signInWithGoogle = () => {
  return signInWithPopup(auth, googleProvider);
};

const logout = () => {
  localStorage.removeItem('mindpulse_guest');
  if (currentUser?.isGuest) {
    setCurrentUser(null);
    return Promise.resolve();
  }
  return signOut(auth);
};

const resetPassword = (email: string) => {
  return sendPasswordResetEmail(auth, email);
};

const continueAsGuest = () => {
    const guestUser = {
      isGuest: true,
      uid: newGuestUid(),
      email: 'guest@mindpulse.local',
      displayName: 'Guest User',
} as AppUser;
try {
  localStorage.setItem('mindpulse_guest', JSON.stringify(guestUser));
} catch { }
setCurrentUser(guestUser);
void syncUserToDatabase(guestUser);
  };

const value = {
  currentUser,
  loading,
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  logout,
  resetPassword,
  continueAsGuest,
};

return (
  <AuthContext.Provider value={value}>
    {!loading && children}
  </AuthContext.Provider>
);
}
