import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { addBooking } from '../../store/slices/bookingSlice';
import { bookingService } from '../../services/bookingService';
import { mockPaymentService } from '../../services/paymentService';
import * as AppleAuthentication from 'expo-apple-authentication';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const PurchaseScreen = ({ route, navigation }) => {
  const { item, selectedDate, selectedTime, menuItems } = route.params;
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('credit_card');
  const [cardData, setCardData] = useState({
    cardName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
  });
  const [errors, setErrors] = useState({});
  const [applePayAvailable, setApplePayAvailable] = useState(false);
  const [googlePayAvailable, setGooglePayAvailable] = useState(false);
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { paymentMethods: savedPaymentMethods } = useSelector(state => state.payments);

  const totalAmount = menuItems
    ? menuItems.reduce((total, item) => total + item.price, 0)
    : item.price;

  // Check payment methods availability
  useEffect(() => {
    checkPaymentMethodsAvailability();
  }, []);

  const checkPaymentMethodsAvailability = async () => {
    // Check Apple Pay availability
    if (Platform.OS === 'ios') {
      try {
        const isAvailable = await AppleAuthentication.isAvailableAsync();
        setApplePayAvailable(isAvailable);
      } catch (error) {
        console.log('Apple Pay not available:', error);
        setApplePayAvailable(false);
      }
    }

    // Check Google Pay availability (Android)
    if (Platform.OS === 'android') {
      // In a real app, you would check Google Pay availability here
      // For now, we'll simulate it as available on Android
      setGooglePayAvailable(true);
    }
  };

  // Payment methods configuration
  const getPaymentMethods = () => {
    const baseMethods = [
      {
        id: 'paypal',
        name: 'PayPal',
        icon: 'logo-paypal',
        type: 'paypal',
        color: '#003087',
      },
    ];

    // Add platform-specific payment methods
    if (Platform.OS === 'ios' && applePayAvailable) {
      baseMethods.unshift({
        id: 'apple_pay',
        name: 'Apple Pay',
        icon: 'logo-apple',
        type: 'apple_pay',
        color: '#000',
      });
    }

    if (Platform.OS === 'android' && googlePayAvailable) {
      baseMethods.unshift({
        id: 'google_pay',
        name: 'Google Pay',
        icon: 'logo-google',
        type: 'google_pay',
        color: '#4285F4',
      });
    }

    // Add saved payment methods
    const savedMethods = savedPaymentMethods.map(method => ({
      id: `saved_${method.id}`,
      name: method.cardName ? `${method.cardName} •••• ${method.lastFour}` : `Carta •••• ${method.lastFour}`,
      icon: 'card',
      type: 'saved',
      color: '#557129',
      data: method,
    }));

    return [...savedMethods, ...baseMethods];
  };

  const paymentMethods = getPaymentMethods();

  const validateForm = () => {
    const newErrors = {};

    if (paymentMethod === 'credit_card') {
      if (!cardData.cardName) newErrors.cardName = 'Nome obbligatorio';
      if (!cardData.cardNumber) newErrors.cardNumber = 'Numero carta obbligatorio';
      if (!cardData.expiryDate) newErrors.expiryDate = 'Data scadenza obbligatoria';
      if (!cardData.cvv) newErrors.cvv = 'CVV obbligatorio';

      if (cardData.cardNumber && cardData.cardNumber.replace(/\s/g, '').length < 13) {
        newErrors.cardNumber = 'Numero carta non valido';
      }

      if (cardData.cvv && cardData.cvv.length < 3) {
        newErrors.cvv = 'CVV non valido';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const simulatePlatformPayment = async (platform) => {
    return new Promise((resolve, reject) => {
      // Simula il processo di pagamento platform-specific
      setTimeout(() => {
        const random = Math.random();
        
        if (random < 0.8) {
          // 80% successo
          resolve({
            success: true,
            transactionId: `${platform}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            token: `mock_${platform}_token`,
            platform: platform,
          });
        } else if (random < 0.9) {
          // 10% fallimento
          reject(new Error(`Pagamento ${platform} fallito - Riprova`));
        } else {
          // 10% annullamento
          reject(new Error(`Pagamento ${platform} annullato`));
        }
      }, 2000);
    });
  };

  const handlePlatformPayment = async (platform) => {
    setLoading(true);
    
    try {
      // In sviluppo, mostra dialogo di simulazione
      if (__DEV__) {
        const userChoice = await new Promise((resolve) => {
          Alert.alert(
            `Simulazione ${platform}`,
            `Scegli lo scenario per ${platform}:`,
            [
              { 
                text: '✅ Successo', 
                onPress: () => resolve('success') 
              },
              { 
                text: '❌ Fallimento', 
                onPress: () => resolve('failure') 
              },
              { 
                text: '⏹️ Annulla', 
                style: 'cancel', 
                onPress: () => resolve('cancel') 
              },
            ]
          );
        });

        if (userChoice === 'cancel') {
          setLoading(false);
          return;
        }

        if (userChoice === 'failure') {
          throw new Error(`Pagamento ${platform} simulato fallito`);
        }
      }

      // Processa il pagamento platform-specific
      const paymentResult = await simulatePlatformPayment(platform);
      
      // Crea la prenotazione
      await completeBooking(paymentResult, platform);

    } catch (error) {
      console.error(`${platform} error:`, error);
      handlePaymentError(error, platform);
    } finally {
      setLoading(false);
    }
  };

  const handleStandardPurchase = async () => {
    if (!validateForm()) {
      Alert.alert('Errore', 'Controlla i dati inseriti');
      return;
    }

    setLoading(true);
    try {
      const paymentResult = await mockPaymentService.processPayment({
        amount: totalAmount,
        method: paymentMethod,
        ...(paymentMethod === 'credit_card' && { cardData }),
      });

      await completeBooking(paymentResult, paymentMethod);

    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('Errore', error.message || 'Errore durante l\'acquisto');
    } finally {
      setLoading(false);
    }
  };

  const completeBooking = async (paymentResult, method) => {
    const bookingData = {
      serviceId: item.id,
      serviceName: item.name,
      serviceType: item.type,
      date: selectedDate,
      time: selectedTime,
      price: totalAmount,
      ...(menuItems && { menuItems }),
      paymentId: paymentResult.transactionId,
      paymentMethod: method,
      paymentPlatform: paymentResult.platform || method,
    };

    const bookingResult = await bookingService.createBooking(bookingData);
    dispatch(addBooking(bookingResult.booking));

    const methodName = getPaymentMethodName(method);
    Alert.alert(
      'Acquisto Completato!',
      `Il tuo ${item.type === 'restaurant' ? 'tavolo' : 'biglietto'} per ${item.name} è stato confermato con ${methodName}!\nImporto: ${totalAmount}€`,
      [
        {
          text: 'OK',
          onPress: () => navigation.navigate('MainTabs', { screen: 'Prenotazioni' }),
        },
      ]
    );
  };

  const getPaymentMethodName = (method) => {
    const names = {
      'apple_pay': 'Apple Pay',
      'google_pay': 'Google Pay',
      'credit_card': 'Carta di Credito',
      'paypal': 'PayPal',
      'saved': 'Carta Salvata',
    };
    return names[method] || method;
  };

  const handlePaymentError = (error, platform) => {
    const platformName = getPaymentMethodName(platform);
    
    if (error.message.includes('annullato')) {
      Alert.alert('Annullato', `Pagamento ${platformName} annullato`);
    } else {
      Alert.alert(
        `Errore ${platformName}`,
        error.message || `Si è verificato un errore durante il pagamento ${platformName}`,
        [
          { text: 'OK' },
          {
            text: 'Usa altro metodo',
            onPress: () => setPaymentMethod('credit_card')
          }
        ]
      );
    }
  };

  const handlePurchase = () => {
    if (paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') {
      handlePlatformPayment(paymentMethod);
    } else {
      handleStandardPurchase();
    }
  };

  const formatCardNumber = (text) => {
    const cleaned = text.replace(/\s/g, '');
    const matches = cleaned.match(/\d{4,16}/g);
    const match = matches ? matches[0] : '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    return parts.length ? parts.join(' ') : text;
  };

  const formatExpiryDate = (text) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    return cleaned;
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
    return paymentMethod === 'apple_pay' || paymentMethod === 'google_pay';
  };

  const isPayPalPayment = () => {
    return paymentMethod === 'paypal';
  }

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

      {/* Card Details */}
      {paymentMethod === 'credit_card' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dettagli Carta</Text>
          <Input
            label="Nome sulla carta"
            value={cardData.cardName}
            onChangeText={(text) => setCardData(prev => ({ ...prev, cardName: text }))}
            placeholder="MARIO ROSSI"
            error={errors.cardName}
            autoCapitalize="words"
          />
          <Input
            label="Numero carta"
            value={cardData.cardNumber}
            onChangeText={(text) => setCardData(prev => ({ 
              ...prev, 
              cardNumber: formatCardNumber(text) 
            }))}
            placeholder="1234 5678 9012 3456"
            keyboardType="numeric"
            maxLength={19}
            error={errors.cardNumber}
          />
          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Input
                label="Scadenza"
                value={cardData.expiryDate}
                onChangeText={(text) => setCardData(prev => ({ 
                  ...prev, 
                  expiryDate: formatExpiryDate(text) 
                }))}
                placeholder="MM/AA"
                keyboardType="numeric"
                maxLength={5}
                error={errors.expiryDate}
              />
            </View>
            <View style={styles.halfInput}>
              <Input
                label="CVV"
                value={cardData.cvv}
                onChangeText={(text) => setCardData(prev => ({ 
                  ...prev, 
                  cvv: text.replace(/\D/g, '') 
                }))}
                placeholder="123"
                keyboardType="numeric"
                maxLength={3}
                secureTextEntry
                error={errors.cvv}
              />
            </View>
          </View>
        </View>
      )}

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
            isPayPalPayment() && styles.paypalPaymentButton,
          ]}
          icon={isPlatformPayment() ? getPaymentMethodIcon(paymentMethod) : null}
        />
        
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  platformNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#557129',
  },
  platformNoticeText: {
    fontSize: 12,
    color: '#557129',
    marginLeft: 8,
    flex: 1,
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
    backgroundColor: '#000',
  },
  paypalPaymentButton: {
    backgroundColor: '#003087',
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
});

export default PurchaseScreen;