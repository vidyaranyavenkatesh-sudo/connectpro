import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence,
  browserLocalPersistence,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from './config';
import { recordLoginActivity } from './services';

const getDeviceInfo = () => {
  const ua = navigator.userAgent;
  let browser = 'Unknown';
  let os = 'Unknown';
  if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Safari')) browser = 'Safari';
  else if (ua.includes('Edge')) browser = 'Edge';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'MacOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iOS') || ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  return { browser, os, userAgent: ua.substring(0, 100) };
};

const checkSuspiciousLogin = async (uid, currentDevice) => {
  try {
    const { collection, query, where, orderBy, limit, getDocs } = await import('firebase/firestore');
    const { db: firestoreDb } = await import('./config');
    const activityRef = collection(firestoreDb, 'loginActivity');
    const recentQ = query(activityRef, where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(5));
    const snap = await getDocs(recentQ);
    const recentLogins = snap.docs.map(d => d.data());
    const knownDevice = recentLogins.some(l => l.browser === currentDevice.browser && l.os === currentDevice.os);
    if (!knownDevice && recentLogins.length > 0) {
      const { createNotification } = await import('./services');
      await createNotification(uid, {
        type: 'suspicious_login',
        fromUid: uid,
        message: `New sign-in detected from ${currentDevice.browser} on ${currentDevice.os}. If this wasn't you, change your password immediately.`,
        browser: currentDevice.browser,
        os: currentDevice.os,
      });
    }
  } catch (err) {
    console.error('Suspicious login check error:', err);
  }
};

export const registerWithEmail = async (email, password, displayName) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  await updateProfile(user, { displayName });
  await sendEmailVerification(user);
  await createUserProfile(user, { displayName });
  await recordLoginActivity(user.uid, {
    type: 'register',
    method: 'email',
    ...getDeviceInfo(),
    success: true,
  });
  return userCredential;
};

export const loginWithEmail = async (email, password, rememberMe = true) => {
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const result = await signInWithEmailAndPassword(auth, email, password);
  const userSnap = await getDoc(doc(db, 'users', result.user.uid));
  if (userSnap.exists() && userSnap.data().banned) {
    await signOut(auth);
    throw new Error('Your account has been suspended. Please contact support.');
  }
  const deviceInfo = getDeviceInfo();
  await recordLoginActivity(result.user.uid, {
    type: 'login',
    method: 'email',
    ...deviceInfo,
    success: true,
  });
  await checkSuspiciousLogin(result.user.uid, deviceInfo);
  return result;
};

export const loginWithGoogle = async () => {
  await setPersistence(auth, browserLocalPersistence);
  const result = await signInWithPopup(auth, googleProvider);
  const userSnap = await getDoc(doc(db, 'users', result.user.uid));
  if (userSnap.exists() && userSnap.data().banned) {
    await signOut(auth);
    throw new Error('Your account has been suspended. Please contact support.');
  }
  await createUserProfile(result.user, {});
  const deviceInfo = getDeviceInfo();
  await recordLoginActivity(result.user.uid, {
    type: 'login',
    method: 'google',
    ...deviceInfo,
    success: true,
  });
  await checkSuspiciousLogin(result.user.uid, deviceInfo);
  return result;
};

export const logout = () => signOut(auth);

export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

export const resendVerification = () => sendEmailVerification(auth.currentUser);

export const deleteAccount = async (password) => {
  const user = auth.currentUser;
  if (!user) throw new Error('No user logged in');
  if (user.providerData[0]?.providerId === 'password') {
    const cred = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, cred);
  }
  const { deleteDoc, doc: firestoreDoc } = await import('firebase/firestore');
  const { db: firestoreDb } = await import('./config');
  await deleteDoc(firestoreDoc(firestoreDb, 'users', user.uid));
  await deleteUser(user);
};

export const createUserProfile = async (user, additionalData) => {
  if (!user) return;
  const userRef = doc(db, 'users', user.uid);
  const snapshot = await getDoc(userRef);
  if (!snapshot.exists()) {
    const { displayName, email, photoURL } = user;
    await setDoc(userRef, {
      uid: user.uid,
      displayName: displayName || additionalData.displayName || '',
      email,
      photoURL: photoURL || '',
      headline: '',
      about: '',
      location: '',
      website: '',
      connections: [],
      connectionRequests: [],
      sentRequests: [],
      followers: [],
      following: [],
      experience: [],
      education: [],
      skills: [],
      badges: [],
      openToWork: false,
      isOnline: false,
      followedHashtags: [],
      banned: false,
      blockedUsers: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
  return userRef;
};

export const observeAuthState = (callback) => onAuthStateChanged(auth, callback);