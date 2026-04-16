import AsyncStorage from '@react-native-async-storage/async-storage';
import { MOCK_DATA } from './constants';

const STORAGE_KEY = '@mockTicket';
const DEFAULT_TIME = '10:30';

const buildMockTicket = (overrides = {}) => {
  const fallbackService = MOCK_DATA?.ATTRACTIONS?.[0];
  const today = new Date();
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();

  return {
    id: overrides.id || `mock-ticket-${Date.now()}`,
    serviceId: fallbackService?.id ?? 'mock-service-1',
    serviceName: fallbackService?.name ?? 'Visita demo Brindisi',
    serviceType: fallbackService?.type ?? 'attraction',
    date,
    time: DEFAULT_TIME,
    price: fallbackService?.price ?? '10',
    status: 'confirmed',
    isMock: true,
    ...overrides,
  };
};

const safeParse = (raw) => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export const isMockTicket = (booking) => {
  if (!booking) return false;
  if (booking.isMock) return true;
  const id = String(booking.id || '');
  return id.startsWith('mock-ticket');
};

export const getOrCreateMockTicket = async () => {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  const parsed = safeParse(stored);
  if (parsed) return parsed;

  const ticket = buildMockTicket();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ticket));
  return ticket;
};

export const saveMockTicket = async (ticket) => {
  if (!ticket) return;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ticket));
};

export const createNewMockTicket = async () => {
  const ticket = buildMockTicket();
  await saveMockTicket(ticket);
  return ticket;
};
