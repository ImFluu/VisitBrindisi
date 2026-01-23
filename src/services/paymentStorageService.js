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

export const savePaymentRecord = async ({
  amount,
  userId,
  transactionId,
  success,
  usedAt,
  useDay,
}) => {
  const baseUrl = getFunctionsBaseUrl();
  const token = await auth().currentUser?.getIdToken();
  if (!token) {
    throw new Error('Utente non autenticato');
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    throw new Error('Importo non valido');
  }
  const response = await fetch(`${baseUrl}/createPayment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amount: numericAmount,
      userId,
      transactionId,
      success,
      usedAt,
      useDay,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || `Request failed with ${response.status}`);
  }

  return response.json();
};
