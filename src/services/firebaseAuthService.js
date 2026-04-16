import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';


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
      const credential = await auth().signInWithEmailAndPassword(email, password);
      return { user: mapUser(credential.user) };
    } catch (error) {
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  async register(userData) {
    const { email, password, name = '', surname = '' } = userData;
    try {
      const cred = await auth().createUserWithEmailAndPassword(email, password);
      await cred.user.updateProfile({ displayName: `${name} ${surname}`.trim() });
      return { user: mapUser(cred.user) };
    } catch (error) {
      throw new Error(this.getErrorMessage(error.code));
    }
  },

  async logout() {
    await auth().signOut();
    return { success: true };
  },

  getCurrentUser() {
    return mapUser(auth().currentUser);
  },

  onAuthStateChange(callback) {
    const unsubscribe = auth().onAuthStateChanged((user) => {
      callback(mapUser(user));
    });
    return unsubscribe;
  },

  async updateProfile(profileData) {
    const user = auth().currentUser;
    if (!user) {
      throw new Error('Utente non autenticato');
    }
    const { name = '', surname = '' } = profileData;
    const displayName = `${name} ${surname}`.trim();
    await user.updateProfile({ displayName });
    await user.reload();
    return { user: mapUser(auth().currentUser) };
  },

  async changePassword(currentPassword, newPassword) {
    const user = auth().currentUser;
    if (!user || !user.email) {
      throw new Error('Utente non autenticato');
    }
    const credential = auth.EmailAuthProvider.credential(user.email, currentPassword);
    await user.reauthenticateWithCredential(credential);
    await user.updatePassword(newPassword);
    return { success: true };
  },

  async sendEmailVerification() {
    const user = auth().currentUser;
    if (user && !user.emailVerified) {
      await user.sendEmailVerification();
      return { success: true, message: 'Email di verifica inviata' };
    }
    return { success: true };
  },

  async signInWithGoogle({ idToken, accessToken } = {}) {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const signInResult = await GoogleSignin.signIn();
    idToken = signInResult.data?.idToken;
    if (!idToken) {
      idToken = signInResult.idToken;
    }
    if (!idToken) {
      throw new Error('No ID token found');
    }
    const googleCredential = auth.GoogleAuthProvider.credential(signInResult.data.idToken);
    return auth().signInWithCredential(googleCredential);
  },

  async onGoogleButtonPress() {

  },

  async signInWithFacebook() {
    throw new Error('Facebook login not available.');
    const result = await LoginManager.logInWithPermissions(['public_profile', 'email']);

    if (result.isCancelled) {
      throw 'User cancelled the login process';
    }

    // Once signed in, get the users AccessToken
    const data = await AccessToken.getCurrentAccessToken();

    if (!data) {
      throw 'Something went wrong obtaining access token';
    }

    // Create a Firebase credential with the AccessToken
    const facebookCredential = FacebookAuthProvider.credential(data.accessToken);

    // Sign-in the user with the credential
    return signInWithCredential(getAuth(), facebookCredential);
  },

  async signInWithApple() {
    // try {
    //   const isAvailable = await AppleAuthentication.isAvailableAsync();
    //   if (!isAvailable) {
    //     throw new Error('Login Apple non disponibile su questo dispositivo');
    //   }
    //   const rawNonce = Crypto.randomUUID();
    //   const hashedNonce = await Crypto.digestStringAsync(
    //     Crypto.CryptoDigestAlgorithm.SHA256,
    //     rawNonce
    //   );
    //   const state = Crypto.randomUUID();

    //   const apple = await AppleAuthentication.signInAsync({
    //     requestedScopes: [
    //       AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
    //       AppleAuthentication.AppleAuthenticationScope.EMAIL,
    //     ],
    //     state,
    //     nonce: hashedNonce,
    //   });

    //   if (!apple.identityToken) {
    //     throw new Error('Token Apple non ricevuto');
    //   }

    //   const provider = new auth.OAuthProvider('apple.com');
    //   const credential = provider.credential({
    //     idToken: apple.identityToken,
    //     rawNonce,
    //   });

    //   const result = await auth().signInWithCredential(credential);
    //   return { user: mapUser(result.user) };
    // } catch (error) {
    //   if (error?.code === 'ERR_CANCELED') {
    //     throw new Error('Login annullato');
    //   }
    //   throw new Error(error?.message || 'Login Apple fallito');
    // }
    // Start the sign-in request
    const appleAuthRequestResponse = await appleAuth.performRequest({
      requestedOperation: appleAuth.Operation.LOGIN,
      requestedScopes: [appleAuth.Scope.FULL_NAME, appleAuth.Scope.EMAIL],
    });
    if (!appleAuthRequestResponse.identityToken) {
      throw new Error('Apple Sign-In failed - no identify token returned');
    }
    const { identityToken, nonce } = appleAuthRequestResponse;
    const appleCredential = AppleAuthProvider.credential(identityToken, nonce);
    return signInWithCredential(getAuth(), appleCredential);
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
