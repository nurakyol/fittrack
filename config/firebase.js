import {
  initializeApp,
  getApp,
  getApps,
} from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyAlzRTeLc9WkJdsSoInvr3LrREqg7fFYSw",
  authDomain: "fittrack-86efa.firebaseapp.com",
  projectId: "fittrack-86efa",
  storageBucket: "fittrack-86efa.firebasestorage.app",
  messagingSenderId: "1069159544883",
  appId: "1:1069159544883:web:f6f4a2e117d89b84ffcb46",
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

let auth;

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error) {
  if (error.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    throw error;
  }
}

const db = getFirestore(app);

export { auth, db };
