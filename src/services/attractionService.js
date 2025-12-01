import api from './api';
import { API_ENDPOINTS, MOCK_DATA } from '../utils/constants';

export const attractionService = {
  // Get attractions
  async getAttractions(location = '') {
    try {
      const params = location ? { location } : {};
      const response = await api.get(API_ENDPOINTS.ATTRACTIONS, { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get restaurants
  async getRestaurants(location = '') {
    try {
      const params = location ? { location } : {};
      const response = await api.get(API_ENDPOINTS.RESTAURANTS, { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get B&B
  async getBNB(location = '') {
    try {
      const params = location ? { location } : {};
      const response = await api.get(API_ENDPOINTS.BNB, { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get service details
  async getServiceDetails(serviceId, serviceType) {
    try {
      const response = await api.get(`${API_ENDPOINTS.SERVICES}/${serviceId}`, {
        params: { type: serviceType },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

// Mock implementation
export const mockAttractionService = {
  async getAttractions(location = '') {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    let attractions = MOCK_DATA.ATTRACTIONS;
    if (location) {
      attractions = attractions.filter(attr =>
        attr.location.toLowerCase().includes(location.toLowerCase())
      );
    }
    
    return { attractions };
  },

  async getRestaurants(location = '') {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    let restaurants = MOCK_DATA.RESTAURANTS;
    if (location) {
      restaurants = restaurants.filter(rest =>
        rest.location.toLowerCase().includes(location.toLowerCase())
      );
    }
    
    return { restaurants };
  },

  async getBNB(location = '') {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    let bnb = MOCK_DATA.BNB;
    if (location) {
      bnb = bnb.filter(b => 
        b.location.toLowerCase().includes(location.toLowerCase())
      );
    }
    
    return { bnb };
  },

  async getServiceDetails(serviceId, serviceType) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    let data;
    switch (serviceType) {
      case 'attraction':
        data = MOCK_DATA.ATTRACTIONS.find(a => a.id === parseInt(serviceId));
        break;
      case 'restaurant':
        data = MOCK_DATA.RESTAURANTS.find(r => r.id === parseInt(serviceId));
        break;
      case 'bnb':
        data = MOCK_DATA.BNB.find(b => b.id === parseInt(serviceId));
        break;
      default:
        data = null;
    }
    
    return { service: data };
  },
};