import {
  initializeApp, getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, setDoc, deleteDoc, onSnapshot, query, where,
} from '../vendor/firebase.js';

const firebaseConfig = {
  apiKey: 'AIzaSyBSFzFmVllru7yD9zLvgCwQ-yHe8ta5Ejk',
  authDomain: 'macros-61775.firebaseapp.com',
  projectId: 'macros-61775',
  storageBucket: 'macros-61775.firebasestorage.app',
  messagingSenderId: '414179478634',
  appId: '1:414179478634:web:3f86d9c1f0212e69238e13',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

let cache;
try {
  cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() });
} catch {
  cache = undefined;
}
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true, ...(cache ? { localCache: cache } : {}) });

export const login = {
  google: () => signInWithPopup(auth, new GoogleAuthProvider()),
  email: (email, pass) => signInWithEmailAndPassword(auth, email, pass),
  register: (email, pass) => createUserWithEmailAndPassword(auth, email, pass),
  reset: (email) => sendPasswordResetEmail(auth, email),
  logout: () => signOut(auth),
};

export { onAuthStateChanged, collection, doc, setDoc, deleteDoc, onSnapshot, query, where };
