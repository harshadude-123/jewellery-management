// Secure cryptographic utilities for Quick-Unlock PIN & session eligibility
// Never stores plain-text PINs or passwords. Requires an active Firebase Auth session.

const SESSION_META_KEY = 'jm_session_meta_v1';
const QUICK_LOCK_STATE_KEY = 'jm_quick_locked_v1';

export function generateSalt(length = 16) {
  const bytes = new Uint8Array(length);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPin(pin, salt) {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${pin}`);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPin(pin, salt, expectedHash) {
  if (!pin || !salt || !expectedHash) return false;
  const computed = await hashPin(pin, salt);
  if (computed.length !== expectedHash.length) return false;
  let mismatch = 0;
  for (let i = 0; i < computed.length; i += 1) {
    mismatch |= computed.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return mismatch === 0;
}

export function saveSessionMeta({ uid, email, fullName, pinEnabled }) {
  try {
    localStorage.setItem(
      SESSION_META_KEY,
      JSON.stringify({
        uid,
        email,
        fullName,
        pinEnabled: Boolean(pinEnabled),
        updatedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function getSessionMeta() {
  try {
    const raw = localStorage.getItem(SESSION_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSessionMeta() {
  try {
    localStorage.removeItem(SESSION_META_KEY);
    sessionStorage.removeItem(QUICK_LOCK_STATE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function setQuickLocked(locked) {
  try {
    if (locked) {
      sessionStorage.setItem(QUICK_LOCK_STATE_KEY, '1');
    } else {
      sessionStorage.removeItem(QUICK_LOCK_STATE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function isQuickLocked() {
  try {
    return sessionStorage.getItem(QUICK_LOCK_STATE_KEY) === '1';
  } catch {
    return false;
  }
}
