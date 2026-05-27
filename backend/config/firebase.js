let admin = null;
let storage = null;
let auth = null;

try {
  const firebaseAdmin = require('firebase-admin');

  if (!firebaseAdmin.apps.length) {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n').replace(/^"|"$/g, '')
      : undefined;

    if (!privateKey || !process.env.FIREBASE_PROJECT_ID || privateKey.includes('PASTE_YOUR')) {
      console.warn('⚠️  Firebase Admin: Missing or placeholder credentials — skipping init');
      console.warn('   Backend will work normally. Firebase features (OTP verify, file upload) need real keys.');
    } else {
      firebaseAdmin.initializeApp({
        credential: firebaseAdmin.credential.cert({
          projectId:   process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey,
        }),
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      });
      console.log('✅ Firebase Admin initialized');
      admin   = firebaseAdmin;
      storage = firebaseAdmin.storage();
      auth    = firebaseAdmin.auth();
    }
  }
} catch (err) {
  console.warn('⚠️  Firebase Admin init failed:', err.message);
  console.warn('   Backend will still run. Fix your FIREBASE_PRIVATE_KEY in backend/.env');
}

module.exports = { admin, storage, auth };
