import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration (real project values)
const firebaseConfig = {
  apiKey: 'AIzaSyDU6yR_ao0VWD7gR1Me4gDZM9KI0tMtTQ4',
  authDomain: 'new-horizon-vm-dafc8.firebaseapp.com',
  databaseURL: 'https://new-horizon-vm-dafc8-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'new-horizon-vm-dafc8',
  storageBucket: 'new-horizon-vm-dafc8.firebasestorage.app',
  messagingSenderId: '802288013749',
  appId: '1:802288013749:web:ff44285d7e9443af38c9fc',
  measurementId: 'G-DN4DBWLBYB',
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firestore
const db = getFirestore(app);

// Initialize Firebase Auth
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

// Emulator setup (commented out on purpose for real Firebase usage)
// import { connectAuthEmulator } from 'firebase/auth';
// import { connectFirestoreEmulator } from 'firebase/firestore';
// connectAuthEmulator(auth, 'http://localhost:9100', { disableWarnings: true });
// connectFirestoreEmulator(db, 'localhost', 8086);

export { auth, db };
export default app;
