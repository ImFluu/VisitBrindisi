import Constants from 'expo-constants';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const configureGoogleSignIn = () => {
  const webClientId = Constants.expoConfig?.extra?.googleAuth?.webClientId;
  if (!webClientId) {
    console.warn('Google Sign-In webClientId missing in app config.');
  }
  GoogleSignin.configure({
    webClientId,
  });
};
