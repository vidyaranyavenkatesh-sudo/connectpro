import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyCa9e0gdkGWgkY6SuvSBW-vjuvHsXNZLuU",
  authDomain: "connect-pro-3a068.firebaseapp.com",
  projectId: "connect-pro-3a068",
  messagingSenderId: "919575967169",
  appId: "1:919575967169:web:33a1b9499cda9708086b40",
  databaseURL: "https://connect-pro-3a068-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

enableIndexedDbPersistence(db).catch(() => {});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export default app;