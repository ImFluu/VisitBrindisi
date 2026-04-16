import { firebaseAuthService } from './firebaseAuthService';
import app from '../config/firebase';
import auth from '@react-native-firebase/auth';

const FUNCTIONS_REGION = 'europe-central2';

const getFunctionsBaseUrl = () => {
  const projectId = app?.options?.projectId;
  if (!projectId) {
    throw new Error('Firebase projectId non disponibile');
  }
  return `https://${FUNCTIONS_REGION}-${projectId}.cloudfunctions.net`;
};

const requestFunction = async (functionName, options = {}) => {
  const baseUrl = getFunctionsBaseUrl();
  const token = await auth().currentUser?.getIdToken();
  if (!token) {
    throw new Error('Utente non autenticato');
  }
  const response = await fetch(`${baseUrl}/${functionName}`, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || `Request failed with ${response.status}`);
  }
  return response.json();
};

const getCurrentUserOrThrow = (userOverride) => {
  const user = userOverride || firebaseAuthService.getCurrentUser();
  if (!user) {
    throw new Error('Utente non autenticato');
  }
  return user;
};

export const bookingService = {
  async getBookings(userOverride) {
    getCurrentUserOrThrow(userOverride);
    return requestFunction('getBookings', { method: 'GET' });
  },

  async createBooking(bookingData, userOverride) {
    getCurrentUserOrThrow(userOverride);
    const payload = {
      ...bookingData,
      status: bookingData.status || 'confirmed',
    };
    return requestFunction('createBooking', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateBookingStatus(bookingId, status) {
    getCurrentUserOrThrow();
    return requestFunction('updateBookingStatus', {
      method: 'PATCH',
      body: JSON.stringify({ bookingId, status }),
    });
  },

  async cancelBooking(bookingId) {
    getCurrentUserOrThrow();
    return requestFunction('cancelBooking', {
      method: 'DELETE',
      body: JSON.stringify({ bookingId }),
    });
  },
};

export const mockBookingService = bookingService;
