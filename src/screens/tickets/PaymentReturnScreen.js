import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPaymentStatus } from '../../services/paymentsApi';

const POLL_TIMEOUT_MS = 90 * 1000;
const POLL_INTERVAL_MS = 3000;

const PaymentReturnScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [statusText, setStatusText] = useState('Verifico pagamento...');

  useEffect(() => {
    const attemptId = route.params?.attemptId;
    let isActive = true;

    if (!attemptId) {
      Alert.alert('Errore', 'Pagamento non valido.');
      navigation.navigate('MainTabs', { screen: 'Prenotazioni' });
      return () => {};
    }

    const poll = async () => {
      const startTime = Date.now();
      while (Date.now() - startTime < POLL_TIMEOUT_MS && isActive) {
        try {
          const result = await getPaymentStatus(attemptId);
          const status = String(result.status || '').toUpperCase();

          if (status === 'PAID') {
            Alert.alert('Pagamento confermato', 'Pagamento completato con successo.', [
              {
                text: 'OK',
                onPress: () => navigation.navigate('MainTabs', { screen: 'Prenotazioni' }),
              },
            ]);
            return;
          }

          if (['FAILED', 'EXPIRED', 'CANCELED'].includes(status)) {
            Alert.alert(
              'Pagamento non confermato',
              'Pagamento fallito, scaduto o annullato.',
              [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('MainTabs', { screen: 'Prenotazioni' }),
                },
              ]
            );
            return;
          }
        } catch (error) {
          setStatusText('Verifico pagamento...');
        }

        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
      }

      Alert.alert(
        'Pagamento non confermato',
        'Pagamento non confermato o scaduto.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('MainTabs', { screen: 'Prenotazioni' }),
          },
        ]
      );
    };

    poll();
    return () => {
      isActive = false;
    };
  }, [navigation, route.params?.attemptId]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color="#557129" />
      <Text style={{ marginTop: 12 }}>{statusText}</Text>
    </View>
  );
};

export default PaymentReturnScreen;
