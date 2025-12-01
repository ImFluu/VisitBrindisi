import api from './api';
import { API_ENDPOINTS } from '../utils/constants';
import { bookingService } from './bookingService';

export const paymentService = {
  // Get user payments
  async getPayments() {
    try {
      const response = await api.get(API_ENDPOINTS.PAYMENTS);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get payment methods
  async getPaymentMethods() {
    try {
      const response = await api.get(API_ENDPOINTS.PAYMENT_METHODS);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Add payment method
  async addPaymentMethod(paymentMethodData) {
    try {
      const response = await api.post(API_ENDPOINTS.ADD_PAYMENT_METHOD, paymentMethodData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Process payment
  async processPayment(paymentData) {
    try {
      const response = await api.post(API_ENDPOINTS.PAYMENTS, paymentData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Mock implementation
export const mockPaymentService = {
  async getPayments() {
    await new Promise(resolve => setTimeout(resolve, 500));

    try {
      const bookings = await bookingService.getBookings();

      // Create payments from confirmed/used bookings
      const payments = bookings
        .filter(booking => booking.status === 'confirmed' || booking.status === 'used')
        .map(booking => ({
          id: `payment_${booking.id}`,
          amount: booking.price,
          date: booking.date,
          description: `Pagamento per ${booking.serviceName}`,
          status: 'completed',
          method: 'credit_card', // Default payment method
        }));

      return {
        payments: payments,
      };
    } catch (error) {
      console.warn('Error loading payments from bookings:', error);
      return {
        payments: [],
      };
    }
  },

  async getPaymentMethods() {
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      methods: [
        
      ],
    };
  },

  async addPaymentMethod(paymentMethodData) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      success: true,
      method: {
        id: Date.now(),
        ...paymentMethodData,
      },
    };
  },

  async processPayment(paymentData) {
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate Apple Pay processing
    if (paymentData.method === 'apple_pay') {
      // In a real implementation, this would validate the Apple Pay token
      // and process the payment through a payment processor
      console.log('Processing Apple Pay payment with token:', paymentData.applePayToken);
    }

    return {
      success: true,
      transactionId: 'tx_' + Date.now(),
      amount: paymentData.amount,
    };
  },
};