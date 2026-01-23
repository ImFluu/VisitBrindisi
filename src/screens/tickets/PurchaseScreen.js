import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import Button from '../../components/ui/Button';
import { createPaymentAttempt, getPaymentStatus } from '../../services/paymentsApi';
import { bookingService } from '../../services/bookingService';
import { savePaymentRecord } from '../../services/paymentStorageService';
import { useDispatch, useSelector } from 'react-redux';
import { addBooking } from '../../store/slices/bookingSlice';

const buildUsageDates = (dateValue, timeValue) => {
  if (!dateValue) {
    return { usedAt: null, useDay: null };
  }

  const baseDate = new Date(dateValue);
  if (Number.isNaN(baseDate.getTime())) {
    return { usedAt: null, useDay: null };
  }

  let usedAtDate = new Date(baseDate);
  if (typeof timeValue === 'string' && timeValue.includes(':')) {
    const [hours, minutes] = timeValue.split(':').map(Number);
    if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
      usedAtDate.setHours(hours, minutes, 0, 0);
    }
  }

  const usedAt = usedAtDate.toISOString();
  const useDay = usedAt.slice(0, 10);
  return { usedAt, useDay };
};

const PurchaseScreen = ({ route, navigation }) => {
  const { item, selectedDate, selectedTime, menuItems } = route.params;
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const [paymentMethod, setPaymentMethod] = useState('pagopa');
  const [paymentStatusText, setPaymentStatusText] = useState('');
  const pollingRef = useRef(false);
  const resultNotifiedRef = useRef(false);
  const savedPaymentRef = useRef(false);
  const metadataRef = useRef(null);
  const user = useSelector(state => state.auth.user);

  const totalAmount = menuItems
    ? menuItems.reduce((total, menuItem) => total + Number(menuItem.price || 0), 0)
    : Number(item.price || 0);

  // Payment methods configuration
  const getPaymentMethods = () => {
    return [
      {
        id: 'pagopa',
        name: 'pagoPA',
        icon: 'link-outline',
        type: 'pagopa',
        color: '#0072CE',
      },
      {
        id: 'card',
        name: 'Carta',
        icon: 'card-outline',
        type: 'saved',
        color: '#557129',
      }
    ];
  };

  const paymentMethods = getPaymentMethods();


  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const pollPaymentStatus = useCallback(async (attemptId) => {
    if (pollingRef.current) {
      return false;
    }
    pollingRef.current = true;
    setPaymentStatusText('Verifico pagamento...');
    console.log('[pagopa] polling status for', attemptId);

    const timeoutMs = 90 * 1000;
    const intervalMs = 3000;
    const startTime = Date.now();

    try {
      while (Date.now() - startTime < timeoutMs) {
        try {
          const result = await getPaymentStatus(attemptId);
          const status = String(result.status || '').toUpperCase();
          console.log('[pagopa] status', status, result.updatedAt);

          if (status === 'PAID') {
            setPaymentStatusText('Pagamento confermato');
            if (!resultNotifiedRef.current) {
              resultNotifiedRef.current = true;
              if (!savedPaymentRef.current && user?.id) {
                const { usedAt, useDay } = buildUsageDates(selectedDate, selectedTime);
                try {
                  await savePaymentRecord({
                    amount: totalAmount,
                    userId: user.id,
                    transactionId: attemptId,
                    success: true,
                    usedAt,
                    useDay,
                  });
                  savedPaymentRef.current = true;
                } catch (error) {
                  console.warn('[pagopa] save payment failed', error.message);
                }
              }
              if (user?.id && metadataRef.current) {
                try {
                  await bookingService.createBooking(
                    {
                      attemptId,
                      serviceId: metadataRef.current.serviceId,
                      serviceName: metadataRef.current.serviceName,
                      serviceType: metadataRef.current.serviceType,
                      date: metadataRef.current.date,
                      time: metadataRef.current.time,
                      price: metadataRef.current.price,
                      status: 'confirmed',
                    },
                    user
                  );
                } catch (error) {
                  console.warn('[pagopa] booking create failed', error.message);
                }
              }
              Alert.alert('Pagamento confermato', 'Pagamento completato con successo.', [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('MainTabs', { screen: 'Prenotazioni' }),
                },
              ]);
            }
            return true;
          }

          if (['FAILED', 'EXPIRED', 'CANCELED'].includes(status)) {
            setPaymentStatusText('Pagamento non confermato / scaduto / annullato');
            if (!resultNotifiedRef.current) {
              resultNotifiedRef.current = true;
              if (!savedPaymentRef.current && user?.id) {
                const { usedAt, useDay } = buildUsageDates(selectedDate, selectedTime);
                try {
                  await savePaymentRecord({
                    amount: totalAmount,
                    userId: user.id,
                    transactionId: attemptId,
                    success: false,
                    usedAt,
                    useDay,
                  });
                  savedPaymentRef.current = true;
                } catch (error) {
                  console.warn('[pagopa] save payment failed', error.message);
                }
              }
              Alert.alert(
                'Pagamento non confermato',
                'Pagamento fallito, scaduto o annullato.'
              );
            }
            return false;
          }
        } catch (error) {
          console.warn('[pagopa] status check failed', error.message);
        }

        await delay(intervalMs);
      }
    } finally {
      pollingRef.current = false;
    }

    setPaymentStatusText('Pagamento non confermato / scaduto / annullato');
    if (!resultNotifiedRef.current) {
      resultNotifiedRef.current = true;
      if (!savedPaymentRef.current && user?.id) {
        const { usedAt, useDay } = buildUsageDates(selectedDate, selectedTime);
        try {
          await savePaymentRecord({
            amount: totalAmount,
            userId: user.id,
            transactionId: attemptId,
            success: false,
            usedAt,
            useDay,
          });
          savedPaymentRef.current = true;
        } catch (error) {
          console.warn('[pagopa] save payment failed', error.message);
        }
      }
    }
    return false;
  }, [navigation, selectedDate, selectedTime, totalAmount, user]);

  const startPagoPaPayment = useCallback(async () => {
    setLoading(true);
    try {
      const noticeId = item.noticeId || item.id || item.name || 'notice';
      const returnUrlBase = 'visitbrindisi://payment-return';
      const metadata = {
        userId: user?.id,
        serviceId: item.id || noticeId,
        serviceName: item.name || 'Servizio',
        serviceType: item.type || item.category || 'service',
        date: selectedDate || new Date().toISOString(),
        time: selectedTime || '00:00',
        price: totalAmount,
      };
      metadataRef.current = metadata;

      const attempt = await createPaymentAttempt(
        totalAmount,
        noticeId,
        user?.id,
        returnUrlBase,
        metadata
      );

      console.log('[pagopa] created attempt', attempt.attemptId);
      setPaymentStatusText('In attesa di conferma...');
      const result = await WebBrowser.openAuthSessionAsync(
        attempt.checkoutUrl,
        returnUrlBase
      );
      if (result.type === 'success' && result.url) {
        await handlePaymentReturnUrl(result.url);
      } else if (result.type === 'cancel') {
        console.log('[pagopa] checkout canceled by user');
      }
    } catch (error) {
      console.error('PagoPA error:', error);
      Alert.alert('Errore', 'Impossibile avviare il pagamento pagoPA');
    } finally {
      setLoading(false);
    }
  }, [item, selectedDate, selectedTime, totalAmount, user]);

  const handlePaymentReturnUrl = useCallback(
    async (url) => {
      const parsed = Linking.parse(url);
      if (!parsed?.path || !parsed.path.includes('payment-return')) {
        return;
      }
      const attemptId = parsed?.queryParams?.attemptId;
      if (!attemptId) {
        return;
      }
      await pollPaymentStatus(attemptId);
    },
    [pollPaymentStatus]
  );

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handlePaymentReturnUrl(url);
    });

    Linking.getInitialURL().then(url => {
      if (url) {
        handlePaymentReturnUrl(url);
      }
    });

    return () => subscription.remove();
  }, [handlePaymentReturnUrl]);

  const handlePagoPA = async () => {
    await startPagoPaPayment();
  };

  const handleCardPayment = async () => {
    if (loading) return;
    setLoading(true);
    const transactionId = `card-${Date.now()}`;
    try {
      console.log('[card] starting payment', {
        transactionId,
        totalAmount,
        userId: user?.id,
        selectedDate,
        selectedTime,
      });
      setPaymentStatusText('Pagamento confermato');
      const noticeId = item.noticeId || item.id || item.name || 'notice';
      const metadata = {
        userId: user?.id,
        serviceId: item.id || noticeId,
        serviceName: item.name || 'Servizio',
        serviceType: item.type || item.category || 'service',
        date: selectedDate || new Date().toISOString(),
        time: selectedTime || '00:00',
        price: totalAmount,
      };
      if (!savedPaymentRef.current && user?.id) {
        const { usedAt, useDay } = buildUsageDates(selectedDate, selectedTime);
        try {
          console.log('[card] saving payment record', {
            amount: totalAmount,
            userId: user.id,
            transactionId,
            usedAt,
            useDay,
          });
          await savePaymentRecord({
            amount: totalAmount,
            userId: user.id,
            transactionId,
            success: true,
            usedAt,
            useDay,
          });
          savedPaymentRef.current = true;
          console.log('[card] payment record saved');
        } catch (error) {
          console.warn('[card] save payment failed', error.message);
        }
      }
      if (user?.id) {
        console.log('[card] creating booking', {
          attemptId: transactionId,
          serviceId: metadata.serviceId,
        });
        const savedBooking = await bookingService.createBooking(
          {
            attemptId: transactionId,
            serviceId: metadata.serviceId,
            serviceName: metadata.serviceName,
            serviceType: metadata.serviceType,
            date: metadata.date,
            time: metadata.time,
            price: metadata.price,
            status: 'confirmed',
          },
          user
        );
        console.log('[card] booking created', savedBooking?.id || savedBooking);
        dispatch(addBooking(savedBooking));
      }
      Alert.alert('Pagamento confermato', 'Pagamento completato con successo.', [
        {
          text: 'OK',
          onPress: () => navigation.navigate('MainTabs', { screen: 'Prenotazioni' }),
        },
      ]);
    } catch (error) {
      console.error('Card payment error:', error);
      Alert.alert('Errore', 'Impossibile completare il pagamento con carta');
    } finally {
      setLoading(false);
    }
  };


  const handlePurchase = () => {
    if (paymentMethod === 'card') {
      handleCardPayment();
      return;
    }
    handlePagoPA();
  };

  const getButtonTitle = () => {
    const method = paymentMethods.find(m => m.id === paymentMethod);
    const methodName = method ? method.name : 'ACQUISTO';
    
    return `${methodName.toUpperCase()} - ${totalAmount}€`;
  };

  const getPaymentMethodIcon = (methodId) => {
    const method = paymentMethods.find(m => m.id === methodId);
    return method ? method.icon : 'card-outline';
  };

  const isPlatformPayment = () => {
    return paymentMethod === 'pagopa';
  };

  return (
    
    <ScrollView style={styles.container}>
      {/* Back Arrow */}
      <View style={styles.backArrowContainer}>
        <TouchableOpacity style={styles.backArrow} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Checkout</Text>
        <Text style={styles.headerSubtitle}>Completa il tuo acquisto</Text>
      </View>

      {/* Order Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Riepilogo Ordine</Text>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Servizio</Text>
          <Text style={styles.summaryValue}>{item.name}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Data e Ora</Text>
          <Text style={styles.summaryValue}>
            {new Date(selectedDate).toLocaleDateString('it-IT')} • {selectedTime}
          </Text>
        </View>
        {menuItems && (
          <View style={styles.menuItems}>
            <Text style={styles.summaryLabel}>Piatti selezionati:</Text>
            {menuItems.map((menuItem, index) => (
              <View key={index} style={styles.menuItem}>
                <Text style={styles.menuItemName}>{menuItem.name}</Text>
                <Text style={styles.menuItemPrice}>{menuItem.price}€</Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Totale</Text>
          <Text style={styles.totalAmount}>{totalAmount}€</Text>
        </View>
      </View>

      {/* Payment Method Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Metodo di Pagamento</Text>
        <View style={styles.paymentMethodsContainer}>
          {paymentMethods.map(method => (
            <TouchableOpacity
              key={method.id}
              style={[
                styles.paymentMethod,
                paymentMethod === method.id && styles.selectedPaymentMethod,
              ]}
              onPress={() => setPaymentMethod(method.id)}
            >
              <View style={styles.methodInfo}>
                <View style={styles.methodIconContainer}>
                  <Ionicons
                    name={method.icon}
                    size={20}
                    color={method.color}
                  />
                </View>
                <View style={styles.methodTextContainer}>
                  <Text style={[
                    styles.methodName,
                    paymentMethod === method.id && styles.selectedMethodName,
                  ]}>
                    {method.name}
                  </Text>
                  {method.type === 'saved' && (
                    <Text style={styles.methodDescription}>Carta salvata</Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {/* Security Badge */}
      <View style={styles.securitySection}>
        <Ionicons name="lock-closed" size={20} color="#4CAF50" />
        <Text style={styles.securityText}>Pagamento sicuro e crittografato</Text>
      </View>

      {/* Purchase Button */}
      <View style={styles.footer}>
        <Button
          title={getButtonTitle()}
          onPress={handlePurchase}
          loading={loading}
          disabled={loading}
          style={[
            styles.purchaseButton,
            isPlatformPayment() && styles.platformPaymentButton,
          ]}
          icon={isPlatformPayment() ? getPaymentMethodIcon(paymentMethod) : null}
        />

        {!!paymentStatusText && (
          <Text style={styles.paymentStatusText}>{paymentStatusText}</Text>
        )}
        
        <Text style={styles.termsText}>
          Cliccando su "Conferma Acquisto" accetti i nostri {' '}
          <Text style={styles.termsLink}>Termini di Servizio</Text>
          {' '}e la{' '}
          <Text style={styles.termsLink}>Privacy Policy</Text>
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  backArrowContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  backArrow: {
    position: 'absolute',
    top: 40,
    left: 20,
    borderWidth: 1,
    borderColor: '#333',
    color: '#333',
    backgroundColor: 'transparent',
    borderRadius: 24,
    padding: 8,
    marginTop: 5,
  },
  header: {
    // marginTop: 80,
    paddingTop: '25%',
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  menuItems: {
    marginTop: 10,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
    paddingLeft: 10,
  },
  menuItemName: {
    fontSize: 14,
    color: '#ffffffb1',
  },
  menuItemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffffb1',
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E714A',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E714A',
  },
  paymentMethodsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    width: '48%',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 32,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  selectedPaymentMethod: {
    borderColor: '#557129',
    backgroundColor: '#f8f9ff',
    borderWidth: 2,
  },
  methodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  methodIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  methodTextContainer: {
    flex: 1,
  },
  methodName: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  selectedMethodName: {
    color: '#000',
    fontWeight: '600',
  },
  methodDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  securitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 10,
  },
  securityText: {
    fontSize: 14,
    color: '#4CAF50',
    marginLeft: 8,
    fontWeight: '500',
  },
  footer: {
    padding: 20,
    marginTop: '30%',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  purchaseButton: {
    marginTop: 0,
    marginBottom: 12,
  },
  platformPaymentButton: {
    backgroundColor: '#0072CE',
  },
  termsText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16,
  },
  termsLink: {
    color: '#2E714A1',
    fontWeight: '500',
  },
  paymentStatusText: {
    textAlign: 'center',
    color: '#2E714A',
    marginBottom: 8,
  },
});

export default PurchaseScreen;























