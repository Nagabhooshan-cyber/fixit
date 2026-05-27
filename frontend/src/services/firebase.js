import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey:            process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain:        process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.REACT_APP_FIREBASE_APP_ID,
};

let app = null;
let auth = null;
let storage = null;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  storage = getStorage(app);
} catch (err) {
  console.error('Firebase initialization failed:', err);
}

export { auth, storage };
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Google sign-in
export const signInWithGoogle = async () => {
  if (!auth) {
    throw { code: 'auth/configuration-not-found', message: 'Firebase auth not initialized. Check your frontend .env configuration.' };
  }
  return signInWithPopup(auth, googleProvider);
};

// reCAPTCHA — safely destroy old one before creating new
export const setupRecaptcha = (elementId) => {
  if (!auth) {
    throw new Error('Firebase auth is not initialized. Cannot configure reCAPTCHA.');
  }

  // Clear any existing verifier to prevent "already rendered" error
  if (window.recaptchaVerifier) {
    try {
      window.recaptchaVerifier.clear();
    } catch (e) {
      // ignore clear errors
    }
    window.recaptchaVerifier = null;
  }

  const el = document.getElementById(elementId);
  if (el) el.innerHTML = '';

  window.recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
    size: 'invisible',
    callback: () => {},
    'expired-callback': () => {
      window.recaptchaVerifier = null;
    },
  });

  return window.recaptchaVerifier;
};

// Send OTP
export const sendOtp = async (phoneNumber, recaptchaVerifier) => {
  if (!auth) throw new Error('Firebase auth is not initialized.');
  return signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
};

// Password reset
export const resetPassword = (email) => {
  if (!auth) throw new Error('Firebase auth is not initialized.');
  return sendPasswordResetEmail(auth, email);
};

export default app;
