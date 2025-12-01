import { MOCK_DATA } from './constants';

// Format currency
export const formatCurrency = (amount, currency = 'EUR') => {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: currency,
  }).format(amount);
};

// Format date
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('it-IT').format(date);
};

// Format time
export const formatTime = (timeString) => {
  return timeString;
};

// Get mock data
export const getMockData = (type) => {
  switch (type) {
    case 'attractions':
      return MOCK_DATA.ATTRACTIONS;
    case 'restaurants':
      return MOCK_DATA.RESTAURANTS;
    case 'bnb':
      return MOCK_DATA.BNB;
    default:
      return [];
  }
};

// Filter data by location
export const filterByLocation = (data, location) => {
  if (!location) return data;
  return data.filter(item => 
    item.location.toLowerCase().includes(location.toLowerCase())
  );
};

// Search data
export const searchData = (data, query) => {
  if (!query) return data;
  return data.filter(item =>
    item.name.toLowerCase().includes(query.toLowerCase()) ||
    item.description.toLowerCase().includes(query.toLowerCase()) ||
    item.location.toLowerCase().includes(query.toLowerCase())
  );
};

// Validate email
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Validate password
export const validatePassword = (password) => {
  return password.length >= 6;
};