import Constants from 'expo-constants';

const fallbackBaseUrl = 'http://192.168.1.45:3001/api';
const extraBaseUrl =
  Constants.expoConfig?.extra?.apiBaseUrl ||
  Constants.manifest?.extra?.apiBaseUrl;

export const API_BASE_URL =
  extraBaseUrl || process.env.EXPO_PUBLIC_API_BASE_URL || fallbackBaseUrl;
