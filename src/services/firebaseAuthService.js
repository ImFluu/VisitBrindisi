import { auth } from '../config/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithCredential,
  sendEmailVerification,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import * as Google from 'expo-auth-session/providers/google';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as AppleAuthentication from 'expo-apple-authentication';

export const firebaseAuthService = {
  // Login user
  async login(email, password) {
    try {
      console.log('Firebase Auth Service: Attempting login with email:', email);
      console.log('Firebase Auth Service: Current auth instance:', auth.app.name);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log('Firebase Auth Service: Login successful for user:', user.email, 'UID:', user.uid);
      console.log('Firebase Auth Service: User displayName:', user.displayName);
      return {
        success: true,
        user: {
          id: user.uid,
          email: user.email,
          name: user.displayName?.split(' ')[0] || '',
          surname: user.displayName?.split(' ')[1] || '',
          createdAt: user.metadata.creationTime,
          language: 'it', // Default
        },
      };
    } catch (error) {
      console.error('Firebase Auth Service: Login error code:', error.code, 'message:', error.message);
      console.error('Firebase Auth Service: Full error object:', error);
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  // Register user
  async register(userData) {
    try {
      const { email, password, name, surname } = userData;
      console.log('Firebase Auth Service: Attempting registration with email:', email, 'name:', name, 'surname:', surname);
      console.log('Firebase Auth Service: Current auth instance:', auth.app.name);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log('Firebase Auth Service: User created successfully, UID:', user.uid, 'email:', user.email);

      // Update display name
      await updateProfile(user, {
        displayName: `${name} ${surname}`,
      });
      console.log('Firebase Auth Service: User profile updated with displayName:', `${name} ${surname}`);

      return {
        success: true,
        user: {
          id: user.uid,
          email: user.email,
          name,
          surname,
          createdAt: user.metadata.creationTime,
          language: 'it',
        },
      };
    } catch (error) {
      console.error('Firebase Auth Service: Registration error code:', error.code, 'message:', error.message);
      console.error('Firebase Auth Service: Full error object:', error);
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  // Logout user
  async logout() {
    try {
      console.log('Firebase Auth Service: Attempting logout');
      await signOut(auth);
      console.log('Firebase Auth Service: Logout successful');
    } catch (error) {
      console.error('Firebase Auth Service: Logout error:', error.message);
      throw new Error('Errore durante il logout');
    }
  },

  // Get current user
  getCurrentUser() {
    const currentUser = auth.currentUser;
    console.log('Firebase Auth Service: Current user:', currentUser ? { uid: currentUser.uid, email: currentUser.email, displayName: currentUser.displayName } : 'No user logged in');
    return currentUser;
  },

  // Listen to auth state changes
  onAuthStateChange(callback) {
    console.log('Firebase Auth Service: Setting up auth state listener');
    return onAuthStateChanged(auth, (user) => {
      console.log('Firebase Auth Service: Auth state changed, user:', user ? { uid: user.uid, email: user.email, displayName: user.displayName } : 'No user');
      callback(user);
    });
  },

  // Sign in with Google
  async signInWithGoogle() {
    try {
      const [request, response, promptAsync] = Google.useAuthRequest({
        androidClientId: 'YOUR_ANDROID_CLIENT_ID',
        iosClientId: 'YOUR_IOS_CLIENT_ID',
        webClientId: 'YOUR_WEB_CLIENT_ID',
      });

      if (response?.type === 'success') {
        const { id_token } = response.params;
        const credential = GoogleAuthProvider.credential(id_token);
        const userCredential = await signInWithCredential(auth, credential);
        const user = userCredential.user;
        return {
          success: true,
          user: {
            id: user.uid,
            email: user.email,
            name: user.displayName?.split(' ')[0] || '',
            surname: user.displayName?.split(' ')[1] || '',
            language: 'it',
          },
        };
      }
    } catch (error) {
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  // Sign in with Facebook
  async signInWithFacebook() {
    try {
      await Facebook.initializeAsync({
        appId: 'YOUR_FACEBOOK_APP_ID',
      });
      const result = await Facebook.logInWithReadPermissionsAsync({
        permissions: ['public_profile', 'email'],
      });
      if (result.type === 'success') {
        const credential = FacebookAuthProvider.credential(result.token);
        const userCredential = await signInWithCredential(auth, credential);
        const user = userCredential.user;
        return {
          success: true,
          user: {
            id: user.uid,
            email: user.email,
            name: user.displayName?.split(' ')[0] || '',
            surname: user.displayName?.split(' ')[1] || '',
            language: 'it',
          },
        };
      }
    } catch (error) {
      throw new Error('Errore login Facebook');
    }
  },

  // Sign in with Apple
  async signInWithApple() {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      const { identityToken } = credential;
      const provider = new OAuthProvider('apple.com');
      const authCredential = provider.credential({
        idToken: identityToken,
      });
      const userCredential = await signInWithCredential(auth, authCredential);
      const user = userCredential.user;
      return {
        success: true,
        user: {
          id: user.uid,
          email: user.email,
          name: user.displayName?.split(' ')[0] || '',
          surname: user.displayName?.split(' ')[1] || '',
          language: 'it',
        },
      };
    } catch (error) {
      throw new Error('Errore login Apple');
    }
  },

  // Update user profile
  async updateProfile(profileData) {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('Nessun utente autenticato');
      }

      const { name, surname } = profileData;
      const displayName = `${name} ${surname}`.trim();

      console.log('Firebase Auth Service: Updating profile for user:', user.uid, 'with displayName:', displayName);

      await updateProfile(user, {
        displayName,
      });

      console.log('Firebase Auth Service: Profile updated successfully');

      // Reload user to get updated data
      await user.reload();
      const updatedUser = auth.currentUser;

      return {
        success: true,
        user: {
          id: updatedUser.uid,
          email: updatedUser.email,
          name: updatedUser.displayName?.split(' ')[0] || '',
          surname: updatedUser.displayName?.split(' ')[1] || '',
          createdAt: updatedUser.metadata.creationTime,
          language: 'it', // Default
        },
      };
    } catch (error) {
      console.error('Firebase Auth Service: Update profile error code:', error.code, 'message:', error.message);

      if (error.code === 'auth/requires-recent-login') {
        throw new Error('Sessione scaduta. Effettua nuovamente il login per aggiornare il profilo.');
      }

      throw new Error(this.getErrorMessage(error.code) || 'Errore aggiornamento profilo');
    }
  },

  // Change password
  async changePassword(passwordData) {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('Nessun utente autenticato');
      }

      const { currentPassword, newPassword } = passwordData;

      // Re-authenticate user with current password
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);

      console.log('Firebase Auth Service: Password changed successfully');

      return {
        success: true,
        message: 'Password cambiata con successo',
      };
    } catch (error) {
      console.error('Firebase Auth Service: Change password error code:', error.code, 'message:', error.message);

      if (error.code === 'auth/wrong-password') {
        throw new Error('Password attuale errata');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('La nuova password è troppo debole');
      } else if (error.code === 'auth/requires-recent-login') {
        throw new Error('Sessione scaduta. Effettua nuovamente il login per cambiare la password.');
      }

      throw new Error(this.getErrorMessage(error.code) || 'Errore cambio password');
    }
  },

  // Send email verification
  async sendEmailVerification() {
    try {
      const user = auth.currentUser;
      if (user && !user.emailVerified) {
        await sendEmailVerification(user);
        return { success: true, message: 'Email di verifica inviata' };
      }
    } catch (error) {
      throw new Error('Errore invio email verifica');
    }
  },

  // Helper to get user-friendly error messages
  getErrorMessage(errorCode) {
    switch (errorCode) {
      case 'auth/user-not-found':
        return 'Utente non trovato';
      case 'auth/wrong-password':
        return 'Password errata';
      case 'auth/email-already-in-use':
        return 'Email già in uso';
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
