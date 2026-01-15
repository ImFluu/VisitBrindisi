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

export const createPaymentAttempt = async (
  amount,
  noticeId,
  userId,
  returnUrlBase,
  metadata
) => {
  const payload = {
    amount,
    noticeId,
  };
  if (userId) {
    payload.userId = userId;
  }
  if (returnUrlBase) {
    payload.returnUrlBase = returnUrlBase;
  }
  if (metadata) {
    payload.metadata = metadata;
  }

  return request('/payments/attempts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const getPaymentStatus = async (attemptId) => {
  return request(`/payments/attempts/${encodeURIComponent(attemptId)}`);
};
