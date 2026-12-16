import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import {
  getManagerProfile,
  createManagerProfile,
  updateManagerProfile,
} from '../services/firestoreService';
import {
  clearSessionMeta,
  getSessionMeta,
  isQuickLocked,
  saveSessionMeta,
  setQuickLocked,
  verifyPin,
} from '../lib/security';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [managerProfile, setManagerProfile] = useState(null);
  const [goldsmithProfile, setGoldsmithProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pinLocked, setPinLocked] = useState(false);

  const loadUserProfile = useCallback(async (user) => {
    if (!user) {
      setManagerProfile(null);
      setGoldsmithProfile(null);
      setPinLocked(false);
      return;
    }

    const mgr = await getManagerProfile(user.uid);
    if (mgr) {
      setManagerProfile(mgr);
      setGoldsmithProfile(null);
      saveSessionMeta({
        uid: user.uid,
        email: user.email,
        fullName: mgr.fullName,
        pinEnabled: mgr.pinEnabled,
      });
      if (mgr.pinEnabled && mgr.pinHash && isQuickLocked()) {
        setPinLocked(true);
      }
      return;
    }

    // Check if this authenticated user is a Goldsmith workbench user
    if (db) {
      const gsQuery = query(collection(db, 'goldsmiths'), where('authUid', '==', user.uid));
      const gsSnap = await getDocs(gsQuery);
      if (!gsSnap.empty) {
        setGoldsmithProfile({ id: gsSnap.docs[0].id, ...gsSnap.docs[0].data() });
        setManagerProfile(null);
        setPinLocked(false);
        return;
      }
    }

    // First-time manager (authenticated in Firebase Auth, no Firestore manager doc yet)
    setManagerProfile(null);
    setGoldsmithProfile(null);
    setPinLocked(false);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    // If a returning user had PIN enabled, lock the session on fresh page load until PIN is verified
    const meta = getSessionMeta();
    if (meta?.pinEnabled) {
      setQuickLocked(true);
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      try {
        await loadUserProfile(user);
      } catch (err) {
        console.error('Error loading user profile:', err);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [loadUserProfile]);

  const signIn = async (email, password) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await setPersistence(auth, browserLocalPersistence);
    const cred = await signInWithEmailAndPassword(auth, email, password);
    setQuickLocked(false);
    setPinLocked(false);
    await loadUserProfile(cred.user);
    return cred.user;
  };

  const registerManager = async (email, password) => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    setQuickLocked(false);
    setPinLocked(false);
    await loadUserProfile(cred.user);
    return cred.user;
  };

  const completeFirstTimeSetup = async (fullName) => {
    if (!firebaseUser) throw new Error('No authenticated user');
    const created = await createManagerProfile({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      fullName: fullName.trim(),
    });
    const fresh = await getManagerProfile(firebaseUser.uid);
    setManagerProfile(fresh || created);
    saveSessionMeta({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      fullName: fullName.trim(),
      pinEnabled: false,
    });
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await loadUserProfile(firebaseUser);
    }
  };

  const unlockWithPin = async (pin) => {
    if (!managerProfile?.pinEnabled || !managerProfile?.pinHash || !managerProfile?.pinSalt) {
      return false;
    }
    const ok = await verifyPin(pin, managerProfile.pinSalt, managerProfile.pinHash);
    if (ok) {
      setQuickLocked(false);
      setPinLocked(false);
    }
    return ok;
  };

  const lockSession = () => {
    if (managerProfile?.pinEnabled && managerProfile?.pinHash) {
      setQuickLocked(true);
      setPinLocked(true);
    }
  };

  const logout = async () => {
    clearSessionMeta();
    setPinLocked(false);
    setManagerProfile(null);
    setGoldsmithProfile(null);
    if (auth) {
      await signOut(auth);
    }
  };

  const resetPassword = async (email) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await sendPasswordResetEmail(auth, email);
  };

  const changePassword = async (newPassword) => {
    if (!auth?.currentUser) throw new Error('No authenticated user');
    await updatePassword(auth.currentUser, newPassword);
    await updateManagerProfile(
      auth.currentUser.uid,
      {},
      managerProfile?.fullName || 'Manager'
    );
  };

  const value = {
    firebaseUser,
    managerProfile,
    goldsmithProfile,
    loading,
    pinLocked,
    isFirebaseConfigured,
    signIn,
    registerManager,
    completeFirstTimeSetup,
    refreshProfile,
    unlockWithPin,
    lockSession,
    logout,
    resetPassword,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
