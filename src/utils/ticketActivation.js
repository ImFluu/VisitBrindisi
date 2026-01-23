import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@ticketActivationTimes';
const ACTIVE_WINDOW_MS = 24 * 60 * 60 * 1000;

const loadActivationMap = async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.log('Ticket activation load error:', error);
    return {};
  }
};

const saveActivationMap = async (map) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    console.log('Ticket activation save error:', error);
  }
};

export const recordTicketActivation = async (bookingId, activatedAt = Date.now()) => {
  if (!bookingId) return;
  const map = await loadActivationMap();
  map[bookingId] = activatedAt;
  await saveActivationMap(map);
};

export const clearTicketActivation = async (bookingId) => {
  if (!bookingId) return;
  const map = await loadActivationMap();
  if (map[bookingId]) {
    delete map[bookingId];
    await saveActivationMap(map);
  }
};

export const syncTicketExpirations = async (bookings = []) => {
  const activationMap = await loadActivationMap();
  const now = Date.now();
  let mapChanged = false;
  let didExpire = false;
  const expiredBookingIds = [];

  const updatedBookings = bookings.map(booking => {
    if (!booking || !booking.id) return booking;

    if (booking.status === 'used') {
      if (!activationMap[booking.id]) {
        activationMap[booking.id] = now;
        mapChanged = true;
      }

      const activatedAt = activationMap[booking.id] || now;
      if (now - activatedAt >= ACTIVE_WINDOW_MS) {
        expiredBookingIds.push(booking.id);
        didExpire = true;
        delete activationMap[booking.id];
        mapChanged = true;
        return { ...booking, status: 'cancelled' };
      }
      return booking;
    }

    if (activationMap[booking.id]) {
      delete activationMap[booking.id];
      mapChanged = true;
    }
    return booking;
  });

  if (mapChanged) {
    await saveActivationMap(activationMap);
  }

  return {
    updatedBookings: didExpire ? updatedBookings : bookings,
    expiredBookingIds,
    didExpire,
  };
};
