import { firebaseAuthService } from './firebaseAuthService';
import { API_BASE_URL } from '../config/api';

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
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
    const user = getCurrentUserOrThrow(userOverride);
    return request(`/bookings?userId=${encodeURIComponent(user.id)}`);
  },

  async createBooking(bookingData, userOverride) {
    const user = getCurrentUserOrThrow(userOverride);
    const payload = {
      ...bookingData,
      userId: user.id,
      status: bookingData.status || 'confirmed',
    };
    return request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateBookingStatus(bookingId, status) {
    getCurrentUserOrThrow();
    return request(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async cancelBooking(bookingId) {
    getCurrentUserOrThrow();
    return request(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'DELETE',
    });
  },
};

export const mockBookingService = bookingService;
