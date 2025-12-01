import React, { useState } from 'react';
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
import { useDispatch } from 'react-redux';
import { addPaymentMethod } from '../../store/slices/paymentSlice';
import { mockPaymentService } from '../../services/paymentService';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const AddPaymentMethodScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [cardData, setCardData] = useState({
    cardName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
  });
  const [errors, setErrors] = useState({});
  const { t } = useTranslation();
  const dispatch = useDispatch();

  // Card circuit detection
  const getCardType = (cardNumber) => {
    const number = cardNumber.replace(/\s/g, '');

    // Visa: starts with 4
    if (/^4/.test(number)) {
      return { type: 'visa', name: 'Visa', icon: 'card' };
    }

    // Mastercard: starts with 5[1-5] or 2[2-7]
    if (/^5[1-5]/.test(number) || /^2[2-7]/.test(number)) {
      return { type: 'mastercard', name: 'Mastercard', icon: 'card' };
    }

    // American Express: starts with 34 or 37
    if (/^3[47]/.test(number)) {
      return { type: 'amex', name: 'American Express', icon: 'card' };
    }

    // Discover: starts with 6011, 622126-622925, 644-649, or 65
    if (/^6011/.test(number) || /^622(1(2[6-9]|[3-9][0-9])|[2-8][0-9]{2}|9([0-1][0-9]|2[0-5]))/.test(number) || /^64[4-9]/.test(number) || /^65/.test(number)) {
      return { type: 'discover', name: 'Discover', icon: 'card' };
    }

    // Diners Club: starts with 300-305, 36, or 38
    if (/^3[0-8]/.test(number)) {
      return { type: 'diners', name: 'Diners Club', icon: 'card' };
    }

    // JCB: starts with 35
    if (/^35/.test(number)) {
      return { type: 'jcb', name: 'JCB', icon: 'card' };
    }

    return { type: 'unknown', name: 'Carta', icon: 'card' };
  };

  const cardType = getCardType(cardData.cardNumber);

  const validateForm = () => {
    const newErrors = {};

    if (!cardData.cardName.trim()) {
      newErrors.cardName = 'Nome obbligatorio';
    }

    if (!cardData.cardNumber) {
      newErrors.cardNumber = 'Numero carta obbligatorio';
    } else {
      const cleanNumber = cardData.cardNumber.replace(/\s/g, '');
      if (cleanNumber.length < 13 || cleanNumber.length > 19) {
        newErrors.cardNumber = 'Numero carta non valido';
      }
      if (!/^\d+$/.test(cleanNumber)) {
        newErrors.cardNumber = 'Solo numeri consentiti';
      }
    }

    if (!cardData.expiryDate) {
      newErrors.expiryDate = 'Data scadenza obbligatoria';
    } else {
      const [month, year] = cardData.expiryDate.split('/');
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear() % 100;
      const currentMonth = currentDate.getMonth() + 1;

      if (!month || !year || month < 1 || month > 12) {
        newErrors.expiryDate = 'Mese non valido';
      } else if (parseInt(year) < currentYear || (parseInt(year) === currentYear && parseInt(month) < currentMonth)) {
        newErrors.expiryDate = 'Carta scaduta';
      }
    }

    if (!cardData.cvv) {
      newErrors.cvv = 'CVV obbligatorio';
    } else {
      const cvvLength = cardType.type === 'amex' ? 4 : 3;
      if (cardData.cvv.length !== cvvLength) {
        newErrors.cvv = `CVV deve essere di ${cvvLength} cifre`;
      }
      if (!/^\d+$/.test(cardData.cvv)) {
        newErrors.cvv = 'Solo numeri consentiti';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const formatCardNumber = (text) => {
    const cleaned = text.replace(/\s/g, '');
    const match = cleaned.match(/\d{1,19}/);
    if (!match) return text;

    const number = match[0];
    const parts = [];

    // Standard format: 4-4-4-4 for all card types
    for (let i = 0; i < number.length; i += 4) {
      parts.push(number.slice(i, i + 4));
    }

    return parts.join(' ');
  };

  const formatExpiryDate = (text) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    return cleaned;
  };

  const handleAddPaymentMethod = async () => {
    if (!validateForm()) {
      Alert.alert('Errore', 'Controlla i dati inseriti');
      return;
    }

    setLoading(true);
    try {
      const paymentMethodData = {
        type: 'credit_card',
        cardName: cardData.cardName.trim(),
        cardNumber: cardData.cardNumber.replace(/\s/g, ''),
        expiryDate: cardData.expiryDate,
        cvv: cardData.cvv,
        cardType: cardType.type,
        lastFour: cardData.cardNumber.replace(/\s/g, '').slice(-4),
      };

      const result = await mockPaymentService.addPaymentMethod(paymentMethodData);
      dispatch(addPaymentMethod(result.method));

      Alert.alert(
        'Successo',
        'Metodo di pagamento aggiunto con successo',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Errore', error.message || 'Errore durante l\'aggiunta del metodo di pagamento');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#1C4320" />
          </TouchableOpacity>
          <Text style={styles.title}>Aggiungi Metodo di Pagamento</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dati Carta</Text>

          {/* Card Type Indicator */}
          {cardData.cardNumber && (
            <View style={styles.cardTypeContainer}>
              <Ionicons name={cardType.icon} size={24} color="#1C4320" />
              <Text style={styles.cardTypeText}>{cardType.name}</Text>
            </View>
          )}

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
                label="Data scadenza"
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
                placeholder={cardType.type === 'amex' ? "1234" : "123"}
                keyboardType="numeric"
                maxLength={cardType.type === 'amex' ? 4 : 3}
                secureTextEntry
                error={errors.cvv}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="AGGIUNGI METODO DI PAGAMENTO"
          onPress={handleAddPaymentMethod}
          loading={loading}
          disabled={loading}
          style={styles.addButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    marginRight: 15,
    marginTop:45,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop:45,
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    margin: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  cardTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9ff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  cardTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  footer: {
    padding: 20,
    paddingBottom: 40,
  },
  addButton: {
    marginTop: 0,
  },
});

export default AddPaymentMethodScreen;
