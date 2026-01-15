import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  OAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithCredential,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { auth } from '../config/firebase';

const mapUser = (user) => {
  if (!user) return null;
  const [firstName = '', lastName = ''] = (user.displayName || '').split(' ');
  return {
    id: user.uid,
    email: user.email,
    name: firstName,
    surname: lastName,
    createdAt: user.metadata?.creationTime,
    language: 'it',
  };
};

export const firebaseAuthService = {
  async login(email, password) {
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      return { user: mapUser(credential.user) };
    } catch (error) {
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  async register(userData) {
    const { email, password, name = '', surname = '' } = userData;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: `${name} ${surname}`.trim() });
      return { user: mapUser(cred.user) };
    } catch (error) {
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  async logout() {
    await signOut(auth);
    return { success: true };
  },

  getCurrentUser() {
    return mapUser(auth.currentUser);
  },

  onAuthStateChange(callback) {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      callback(mapUser(user));
    });
    return unsubscribe;
  },

  async updateProfile(profileData) {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Utente non autenticato');
    }
    const { name = '', surname = '' } = profileData;
    const displayName = `${name} ${surname}`.trim();
    await updateProfile(user, { displayName });
    await user.reload();
    return { user: mapUser(auth.currentUser) };
  },

  async changePassword(currentPassword, newPassword) {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('Utente non autenticato');
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    return { success: true };
  },

  async sendEmailVerification() {
    const user = auth.currentUser;
    if (user && !user.emailVerified) {
      await sendEmailVerification(user);
      return { success: true, message: 'Email di verifica inviata' };
    }
    return { success: true };
  },

  async signInWithGoogle({ idToken, accessToken } = {}) {
    if (!idToken && !accessToken) {
      throw new Error('Token Google non ricevuto');
    }
    const credential = GoogleAuthProvider.credential(idToken, accessToken);
    const result = await signInWithCredential(auth, credential);
    return { user: mapUser(result.user) };
  },

  async signInWithFacebook() {
    throw new Error('Login Facebook non configurato');
  },

  async signInWithApple() {
    try {
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (!isAvailable) {
        throw new Error('Login Apple non disponibile su questo dispositivo');
      }
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce
      );
      const state = Crypto.randomUUID();

      const apple = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        state,
        nonce: hashedNonce,
      });

      if (!apple.identityToken) {
        throw new Error('Token Apple non ricevuto');
      }

      const provider = new OAuthProvider('apple.com');
      const credential = provider.credential({
        idToken: apple.identityToken,
        rawNonce,
      });

      const result = await signInWithCredential(auth, credential);
      return { user: mapUser(result.user) };
    } catch (error) {
      if (error?.code === 'ERR_CANCELED') {
        throw new Error('Login annullato');
      }
      throw new Error(error?.message || 'Login Apple fallito');
    }
  },

  getErrorMessage(errorCode) {
    switch (errorCode) {
      case 'auth/user-not-found':
        return 'Utente non trovato';
      case 'auth/wrong-password':
        return 'Password errata';
      case 'auth/email-already-in-use':
        return 'Email gia in uso';
      case 'auth/weak-password':
        return 'Password troppo debole';
      case 'auth/invalid-email':
        return 'Email non valida';
      case 'auth/invalid-credential':
        return 'Credenziali non valide';
      case 'auth/requires-recent-login':
        return 'Sessione scaduta. Effettua nuovamente il login.';
      default:
        return 'Errore di autenticazione';
    }
  },
};
