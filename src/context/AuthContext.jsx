import React, { createContext, useContext, useEffect, useState } from 'react';
import { observeAuthState } from '../firebase/auth';
import { getUserProfile } from '../firebase/services';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const refreshProfile = async () => {
    if (!currentUser) return;
    const profile = await getUserProfile(currentUser.uid);
    setUserProfile(profile);
  };

  useEffect(() => {
    let timer;
    const reset = () => {
      clearTimeout(timer);
      if (!currentUser) return;
      timer = setTimeout(async () => {
        const { logout } = await import('../firebase/auth');
        await logout();
      }, 30 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, reset));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, reset));
    };
  }, [currentUser]);

  useEffect(() => {
    const unsub = observeAuthState(async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const profile = await getUserProfile(user.uid);
          if (profile?.banned) {
            const { logout } = await import('../firebase/auth');
            await logout();
            setCurrentUser(null);
            setUserProfile(null);
            setLoading(false);
            return;
          }
          setUserProfile(profile);
          await updateDoc(doc(db, 'users', user.uid), { isOnline: true });
          if (!localStorage.getItem('connectpro_onboarded')) {
            setTimeout(() => setShowOnboarding(true), 2000);
          }
        } catch (err) {
          console.error('Auth context error:', err);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const handleUnload = () => {
      if (currentUser) {
        updateDoc(doc(db, 'users', currentUser.uid), { isOnline: false }).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [currentUser]);

  const value = {
    currentUser,
    userProfile,
    refreshProfile,
    loading,
    showOnboarding,
    setShowOnboarding,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}