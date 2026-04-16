import React, { useEffect } from 'react';
import { Provider, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/store/store';
import AppNavigator from './src/navigation/AppNavigator';
import { I18nextProvider } from 'react-i18next';
import i18n from './src/utils/i18n';
import { StatusBar } from 'expo-status-bar';
import { firebaseAuthService } from './src/services/firebaseAuthService';
import { loginSuccess, logout } from './src/store/slices/authSlice';
import { setInitializing } from './src/store/slices/authSlice';
import { lightTheme, darkTheme } from './src/styles/theme';
import { loadFonts } from './assets/fonts/expo-fonts';
import { TutorialProvider } from './src/context/TutorialContext';
import { configureGoogleSignIn } from './src/services/googleSignInConfig';

function I18nProviderWrapper({ children }) {
  const currentLanguage = useSelector(state => state.language.currentLanguage);

  useEffect(() => {
    i18n.changeLanguage(currentLanguage);
  }, [currentLanguage]);

  return <>{children}</>;
}

function ThemeProvider({ children }) {
  const isDarkMode = useSelector(state => state.darkMode.isDarkMode);
  const theme = isDarkMode ? darkTheme : lightTheme;

  // Qui puoi passare il tema ai componenti figli se necessario
  // Per ora, lo StatusBar può essere aggiornato
  return (
    <>
      {children}
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  useEffect(() => {
    // Carica i font personalizzati
    loadFonts();
    configureGoogleSignIn();

    const unsubscribe = firebaseAuthService.onAuthStateChange(user => {
      if (user) {
        const displayParts = (user.displayName || '').split(' ');
        const userData = {
          id: user.uid || user.id,
          email: user.email,
          name: user.name ?? displayParts[0] ?? '',
          surname: user.surname ?? displayParts[1] ?? '',
          language: user.language || 'it',
        };
        store.dispatch(loginSuccess(userData));
      } else {
        store.dispatch(logout());
      }
      // mark that initial auth resolution has completed
      store.dispatch(setInitializing(false));
    });

    return () => unsubscribe();
  }, []);

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <I18nextProvider i18n={i18n}>
          <I18nProviderWrapper>
            <ThemeProvider>
              <TutorialProvider>
                <AppNavigator />
              </TutorialProvider>
            </ThemeProvider>
          </I18nProviderWrapper>
        </I18nextProvider>
      </PersistGate>
    </Provider>
  );
}
