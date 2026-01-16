import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { loginStart, loginSuccess, loginFailure } from '../../store/slices/authSlice';
import { firebaseAuthService } from '../../services/firebaseAuthService';
import { validateForm } from '../../utils/validation';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

WebBrowser.maybeCompleteAuthSession();

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const dispatch = useDispatch();
  const { loading } = useSelector(state => state.auth);
  const { t } = useTranslation();
  const isExpoGo = Constants.appOwnership === 'expo';
  const redirectUri = makeRedirectUri({
    scheme: Constants.expoConfig?.scheme,
    useProxy: isExpoGo,
  });
  const googleAuthConfig = Constants.expoConfig?.extra?.googleAuth || {};
  const [googleRequest, , promptGoogleSignIn] = Google.useIdTokenAuthRequest({
    iosClientId: googleAuthConfig.iosClientId,
    androidClientId: googleAuthConfig.androidClientId,
    webClientId: googleAuthConfig.webClientId,
    expoClientId: googleAuthConfig.expoClientId,
    redirectUri,
  });

  useEffect(() => {
    let isMounted = true;
    if (Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync().then((available) => {
        if (isMounted) {
          setIsAppleAvailable(available);
        }
      });
    }
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogin = async () => {
    // Validate form
    const validation = validateForm({ email, password });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    dispatch(loginStart());

    try {
      const result = await firebaseAuthService.login(email.trim(), password);
      dispatch(loginSuccess(result.user));
    } catch (error) {
      dispatch(loginFailure(error.message));
      Alert.alert('Errore', error.message || 'Credenziali non valide');
    }
  };

  const handleGoogleLogin = async () => {
    dispatch(loginStart());
    try {
      const useProxy = isExpoGo;
      const result = await promptGoogleSignIn({ useProxy });
      if (!result || result.type !== 'success') {
        throw new Error('Login annullato');
      }
      const { id_token: idToken, access_token: accessToken } = result.params || {};
      const authResult = await firebaseAuthService.signInWithGoogle({ idToken, accessToken });
      dispatch(loginSuccess(authResult.user));
    } catch (error) {
      dispatch(loginFailure(error.message));
      Alert.alert('Errore', error.message || 'Login Google fallito');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('welcome')}</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder= {t('insertMail')}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            icon="mail"
            labelColor="#fff"
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder={t('insertPassword')}
            secureTextEntry
            error={errors.password}
            icon="lock-closed"
            labelColor="#fff"
          />

          <Button
            title={t('continue')}
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
            style={styles.continueBtn}
          />

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text style={styles.forgotPasswordText}>
              {t('forgotPassword')}
            </Text>
          </TouchableOpacity>
            <Text style={styles.accesWith}>
              {t('accesWith')}
            </Text>
        </View>

        {/* Social login icons */}
        <View style={styles.socialLoginContainer}>
          <TouchableOpacity
            onPress={handleGoogleLogin}
            disabled={loading || !googleRequest}
            style={styles.socialIcon}
          >
            <Ionicons name="logo-google" size={40} color="#2E714A" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={async () => {
              dispatch(loginStart());
              try {
                const result = await firebaseAuthService.signInWithFacebook();
                dispatch(loginSuccess(result.user));
              } catch (error) {
                dispatch(loginFailure(error.message));
                Alert.alert('Errore', error.message || 'Login Facebook fallito');
              }
            }}
            disabled={loading}
            style={styles.socialIcon}
          >
            <Ionicons name="logo-facebook" size={40} color="#2E714A" />
          </TouchableOpacity>
          {isAppleAvailable ? (
            <TouchableOpacity
              onPress={async () => {
                dispatch(loginStart());
                try {
                  const result = await firebaseAuthService.signInWithApple();
                  dispatch(loginSuccess(result.user));
                } catch (error) {
                  dispatch(loginFailure(error.message));
                  Alert.alert('Errore', error.message || 'Login Apple fallito');
                }
              }}
              disabled={loading}
              style={styles.socialIcon}
            >
              <Ionicons name="logo-apple" size={40} color="#2E714A" />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('noAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerLink}>{t('register')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C4320',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#fff',
  },
  form: {
    marginBottom: 30,
  },
  forgotPassword: {
    alignItems: 'center',
    marginTop: 15,
  },
  forgotPasswordText: {
    color: '#2E714A',
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },
  footerText: {
    fontSize: 14,
    color: '#fff',
  },
  registerLink: {
    color: '#2E714A',
    fontSize: 14,
    fontWeight: 'bold',
  },
  continueBtn: {
    borderRadius: 24,
    marginTop: 17,
  },
  socialLoginContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  socialIcon: {
    // borderWidth: 1,
    borderRadius: 24,
    // backgroundColor: '#fff',
  },

  accesWith:  {
    color: '#fff',
    fontSize: 20,
    textAlign: 'center',
    marginTop: 15,
    fontWeight: 499,

  }
});

// import { TouchableOpacity } from 'react-native';
export default LoginScreen;
