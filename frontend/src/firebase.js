import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDummyKeyForBuildSafety',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'jersico-auth.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'jersico-auth',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'jersico-auth.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1234567890',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1234567890:web:abcdef123456',
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
// Force real account selection prompt every time so users choose their own account
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

/**
 * Triggers authentic Google Account Chooser popup via Firebase.
 * Returns the authenticated user profile and Google's cryptographic ID token (virtual signature).
 */
export const signInWithGooglePopup = async () => {
  const result = await signInWithPopup(auth, googleProvider);
  const idToken = await result.user.getIdToken();
  return {
    user: result.user,
    idToken,
  };
};

/**
 * Signs out the current Firebase user.
 */
export const logoutGoogleFirebase = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.warn('[Firebase] Sign out error:', error);
  }
};
