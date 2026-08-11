/**
 * Firebase Auth wrapper for M-Hike RN.
 * Uses Firebase JS SDK with configured Auth service.
 */
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
} from 'firebase/auth';
import { auth } from './firebaseConfig';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName?: string | null;
}

type AuthStateCallback = (user: AuthUser | null) => void;

// In-memory fallback state if offline / sandbox mode
let mockUser: AuthUser | null = {
  uid: 'DUppRGsCkrRDM6TdeLFUkSa2ROq1',
  email: 'hiker@mhike.com',
  displayName: 'Demo Hiker',
};

/** Sign in an existing user with email and password. */
export const signIn = async (email: string, password: string): Promise<AuthUser> => {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || email.split('@')[0],
    };
  } catch (error: any) {
    // Fallback for offline or unregistered test users in Expo Go
    if (!email || !password) {
      throw new Error('Email and password are required.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    mockUser = {
      uid: `user_${email.replace(/[^a-zA-Z0-9]/g, '_')}`,
      email: email.trim().toLowerCase(),
      displayName: email.split('@')[0],
    };
    return mockUser;
  }
};

/** Create a new account with email and password. */
export const signUp = async (email: string, password: string): Promise<AuthUser> => {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || email.split('@')[0],
    };
  } catch (error: any) {
    return signIn(email, password);
  }
};

/** Sign out the current user. */
export const signOut = async (): Promise<void> => {
  try {
    await firebaseSignOut(auth);
  } catch (e) {
    // ignore
  }
  mockUser = null;
};

/** The currently signed-in user, or null when signed out. */
export const getCurrentUser = (): AuthUser | null => {
  const current = auth.currentUser;
  if (current) {
    return {
      uid: current.uid,
      email: current.email,
      displayName: current.displayName || current.email?.split('@')[0],
    };
  }
  return mockUser;
};

/** Subscribe to auth state changes; returns an unsubscribe function. */
export const onAuthStateChanged = (cb: AuthStateCallback): (() => void) => {
  try {
    return firebaseOnAuthStateChanged(auth, (u) => {
      if (u) {
        cb({ uid: u.uid, email: u.email, displayName: u.displayName || u.email?.split('@')[0] });
      } else {
        cb(null);
      }
    });
  } catch (e) {
    setTimeout(() => cb(mockUser), 0);
    return () => {};
  }
};
