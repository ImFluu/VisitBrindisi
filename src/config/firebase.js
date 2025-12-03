import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { connectAuthEmulator } from 'firebase/auth';
import { Platform, LogBox, NativeModules } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDU6yR_ao0VWD7gR1Me4gDZM9KI0tMtTQ4",
  authDomain: "demo.firebaseapp.com",
  projectId: "new-horizon-vm-dafc8",
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firestore FIRST (before connecting to emulator)
const db = getFirestore(app);

// Initialize Firebase Auth FIRST (before connecting to emulator)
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

const resolveEmulatorHost = () => {
  // Allow explicit override for physical devices on LAN
  if (process.env.EXPO_PUBLIC_EMULATOR_HOST) {
    return process.env.EXPO_PUBLIC_EMULATOR_HOST;
  }

  // Try to read host/IP from Expo config (more reliable on physical device than scriptURL with tunnel)
  const expoHost =
    Constants.expoConfig?.hostUri ||
    Constants.manifest?.hostUri ||
    Constants.manifest?.debuggerHost ||
    Constants.expoGoConfig?.debuggerHost;

  if (expoHost) {
    const match = expoHost.match(/^([^:]+)/);
    if (match?.[1]) {
      return match[1];
    }
  }

  // Try to infer Metro host from the bundle URL (works on simulator and device)
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (scriptURL) {
    const match = scriptURL.match(/\/\/([^/:]+)(?::\d+)?/);
    if (match?.[1]) {
      return match[1];
    }
  }

  // Fallback: Android emulator special host or localhost for iOS
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
};

// You can disable emulators with EXPO_PUBLIC_USE_FIREBASE_EMULATOR=false (e.g. for real backend tests on device)
// Exclude standalone builds (physical devices) to allow real Firebase auth for Apple login
const shouldUseEmulator =
  __DEV__ && Constants.executionEnvironment !== 'standalone' && process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR !== 'false';

// NOW connect to emulators in development
if (shouldUseEmulator) {
  console.log('Connecting to Firebase emulators for development');
  // iOS simulatore usa localhost; su device fisico serve l'IP LAN; Android emulatore 10.0.2.2 come ultimo fallback
  const emulatorHost = resolveEmulatorHost();

  const authEmulatorHost = `http://${emulatorHost}:9100`;
  
  console.log('Using Auth emulator host:', authEmulatorHost); // CORRETTO: parentesi tonde
  
  try {
    connectAuthEmulator(auth, authEmulatorHost, { disableWarnings: true });
    console.log('✅ Auth emulator connected successfully');
  } catch (error) {
    console.warn('❌ Auth emulator connection failed:', error.message);
  }
  
  try {
    connectFirestoreEmulator(db, emulatorHost, 8086);
    console.log('✅ Firestore emulator connected successfully');
  } catch (error) {
    console.warn('❌ Firestore emulator connection failed:', error.message);
  }
  
  LogBox.ignoreLogs(['Setting a timer for a long period of time']);
}

export { auth, db };
export default app;
