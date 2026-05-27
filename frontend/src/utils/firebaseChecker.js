export const checkFirebaseConfig = () => {
  const required = {
    REACT_APP_FIREBASE_API_KEY:            process.env.REACT_APP_FIREBASE_API_KEY,
    REACT_APP_FIREBASE_AUTH_DOMAIN:        process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
    REACT_APP_FIREBASE_PROJECT_ID:         process.env.REACT_APP_FIREBASE_PROJECT_ID,
    REACT_APP_FIREBASE_STORAGE_BUCKET:     process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
    REACT_APP_FIREBASE_MESSAGING_SENDER_ID:process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
    REACT_APP_FIREBASE_APP_ID:             process.env.REACT_APP_FIREBASE_APP_ID,
  };
  const placeholders = ['your_api_key','your-project','AIzaSy_PASTE','123456789012','1:123'];
  const missing = [], invalid = [];
  for (const [key, val] of Object.entries(required)) {
    if (!val) { missing.push(key); continue; }
    if (placeholders.some(p => val.includes(p))) invalid.push(key);
  }
  if (missing.length > 0) {
    console.error('FIREBASE CONFIG MISSING:', missing.join(', '));
    console.error('Fix: Fill in frontend/.env with real Firebase keys from Firebase Console');
  }
  if (invalid.length > 0) {
    console.error('FIREBASE PLACEHOLDERS DETECTED:', invalid.join(', '));
    console.error('Fix: Replace placeholder values in frontend/.env with real Firebase keys');
  }
  if (missing.length === 0 && invalid.length === 0) {
    console.log('Firebase config OK');
  }
  return { ok: missing.length === 0 && invalid.length === 0 };
};
