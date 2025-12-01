import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

export const authService = {
  // Login user
  async login(email, password) {
    try {
      const response = await api.post(API_ENDPOINTS.LOGIN, {
        email,
        password,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Register user
  async register(userData) {
    try {
      console.log('Auth Service: Attempting backend registration with data:', { email: userData.email, name: userData.name, surname: userData.surname });
      const response = await api.post(API_ENDPOINTS.REGISTER, userData);
      console.log('Auth Service: Backend registration successful, response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Auth Service: Backend registration error:', error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  // Forgot password
  async forgotPassword(email) {
    try {
      const response = await api.post(API_ENDPOINTS.FORGOT_PASSWORD, {
        email,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Reset password
  async resetPassword(token, newPassword) {
    try {
      const response = await api.post(API_ENDPOINTS.RESET_PASSWORD, {
        token,
        newPassword,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get user profile
  async getProfile() {
    try {
      const response = await api.get(API_ENDPOINTS.PROFILE);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Update user profile
  async updateProfile(profileData) {
    try {
      const response = await api.put(API_ENDPOINTS.UPDATE_PROFILE, profileData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Change password
  async changePassword(passwordData) {
    try {
      const response = await api.put(API_ENDPOINTS.CHANGE_PASSWORD, passwordData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Mock implementation for development
export const mockAuthService = {
  async login(email, password) {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (email === 'user@example.com' && password === 'password') {
      return {
        success: true,
        user: {
          id: 1,
          email,
          name: 'Mario',
          surname: 'Rossi',
          language: 'it',
        },
        token: 'mock-jwt-token',
      };
    } else {
      throw new Error('Credenziali non valide');
    }
  },

  async register(userData) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      success: true,
      user: {
        id: Date.now(),
        ...userData,
      },
      token: 'mock-jwt-token',
    };
  },

  async forgotPassword(email) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      success: true,
      message: 'Email di reset inviata',
    };
  },
};  