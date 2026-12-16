import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.authDomain &&
    !firebaseConfig.apiKey.includes('your_api_key') &&
    !firebaseConfig.projectId.includes('your_project_id')
);

let app = null;
let auth = null;
let db = null;
let firebaseInitError = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    firebaseInitError = err?.message || 'Failed to initialize Firebase SDK';
    console.error('Firebase initialization error:', err);
  }
}

export const emailConfig = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '',
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '',
  webhookUrl: import.meta.env.VITE_EMAIL_WEBHOOK_URL || '',
};

export const isEmailConfigured = Boolean(
  emailConfig.webhookUrl ||
    (emailConfig.serviceId && emailConfig.templateId && emailConfig.publicKey)
);

export { app, auth, db, firebaseInitError };
