import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import authSlice from './slices/authSlice';
import bookingSlice from './slices/bookingSlice';
import paymentSlice from './slices/paymentSlice';
import languageSlice from './slices/languageSlice';
import attractionSlice from './slices/attractionSlice';
import darkModeSlice from './slices/darkModeSlice';

// Configurazione persistenza per il paymentSlice
const paymentPersistConfig = {
  key: 'payments',
  storage: AsyncStorage,
  whitelist: ['paymentMethods'], // Salva solo i metodi di pagamento
};

// Configurazione persistenza per l'authSlice
const authPersistConfig = {
  key: 'auth',
  storage: AsyncStorage,
  whitelist: ['tutorialCompleted'], // Salva solo il completamento tutorial
};

const persistedPaymentSlice = persistReducer(paymentPersistConfig, paymentSlice);
const persistedAuthSlice = persistReducer(authPersistConfig, authSlice);

export const store = configureStore({
  reducer: {
    auth: persistedAuthSlice,
    bookings: bookingSlice,
    payments: persistedPaymentSlice,
    language: languageSlice,
    attractions: attractionSlice,
    darkMode: darkModeSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export const persistor = persistStore(store);
