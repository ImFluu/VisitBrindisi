import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import {
  fetchPaymentsStart,
  fetchPaymentsSuccess,
  fetchPaymentsFailure,
  fetchPaymentMethodsStart,
  fetchPaymentMethodsSuccess,
  deletePaymentMethod,
} from '../../store/slices/paymentSlice';
import { mockPaymentService } from '../../services/paymentService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const PaymentsScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('methods');
  const dispatch = useDispatch();
  const { payments, paymentMethods } = useSelector(state => state.payments);
  const { t } = useTranslation();
  const tabAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setRefreshing(true);

    try {
      // Load payments
      dispatch(fetchPaymentsStart());
      const paymentsResult = await mockPaymentService.getPayments();
      dispatch(fetchPaymentsSuccess(paymentsResult.payments));

      // NON caricare metodi di pagamento dal server - usa solo quelli persistiti
      // I metodi di pagamento sono gestiti solo tramite Redux persist
    } catch (error) {
      dispatch(fetchPaymentsFailure(error.message));
      Alert.alert('Errore', 'Impossibile caricare i dati');
    } finally {
      setRefreshing(false);
    }
  };

  const getPaymentMethodIcon = (type) => {
    switch (type) {
      case 'credit_card':
        return 'card-outline';
      case 'paypal':
        return 'logo-paypal';
      case 'apple_pay':
        return 'logo-apple';
      case 'google_pay':
        return 'logo-google';
      default:
        return 'card-outline';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('it-IT');
  };

  const handleDeletePaymentMethod = (methodId) => {
    Alert.alert(
      'Elimina Metodo di Pagamento',
      'Sei sicuro di voler eliminare questo metodo di pagamento?',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => {
            dispatch(deletePaymentMethod(methodId));
            Alert.alert('Eliminato', 'Metodo di pagamento eliminato con successo');
          }
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Back Arrow */}
      <View style={styles.backArrowContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backArrow}>
          <Ionicons name="arrow-back" size={24} color="#1C4320" />
        </TouchableOpacity>
      </View>
      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'methods' && styles.activeTab]}
          onPress={() => setActiveTab('methods')}
        >
          <Text style={[styles.tabText, activeTab === 'methods' && styles.activeTabText]}>
            Metodi di Pagamento
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            Cronologia
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadData} />
        }
      >
        {activeTab === 'methods' ? (
          <View style={styles.section}>

            {paymentMethods.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="card" size={64} color="#1C4320" />
                <Text style={styles.emptyStateTitle}>Nessun metodo di pagamento</Text>
                <Text style={styles.emptyStateText}>
                  Aggiungi un metodo di pagamento per effettuare acquisti
                </Text>
                <Button
                  title="Aggiungi Metodo di Pagamento"
                  onPress={() => navigation.navigate('AddPaymentMethod')}
                  style={styles.addMethodButton}
                />
              </View>
            ) : (
              paymentMethods.map(method => (
                <View key={method.id} style={styles.paymentMethod}>
                  <View style={styles.methodInfo}>
                    <Ionicons
                      name={getPaymentMethodIcon(method.type)}
                      size={24}
                      color="#1C4320"
                    />
                    <View style={styles.methodDetails}>
                      <Text style={styles.methodName}>
                        {method.cardName || 'Metodo di pagamento'}
                      </Text>
                      <Text style={styles.methodNumber}>
                        {method.lastFour ? `•••• ${method.lastFour}` : 'Carta salvata'}
                      </Text>
                      {method.expiryDate && (
                        <Text style={styles.expiryDate}>
                          Scade: {method.expiryDate}
                        </Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.moreButton}
                    onPress={() => handleDeletePaymentMethod(method.id)}
                  >
                    <Ionicons name="ellipsis-vertical" size={16} color="#666" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cronologia Pagamenti</Text>

            {payments.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="receipt" size={64} color="#ccc" />
                <Text style={styles.emptyStateTitle}>Nessun pagamento</Text>
                <Text style={styles.emptyStateText}>
                  Non hai ancora effettuato nessun pagamento
                </Text>
              </View>
            ) : (
              payments.map(payment => (
                <View key={payment.id} style={styles.paymentItem}>
                  <View style={styles.paymentInfo}>
                    <Text style={styles.paymentDescription}>
                      {payment.description}
                    </Text>
                    <Text style={styles.paymentDate}>
                      {formatDate(payment.date)}
                    </Text>
                  </View>
                  <View style={styles.paymentAmount}>
                    <Text style={styles.amount}>-{payment.amount}€</Text>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: payment.status === 'completed' ? '#4CAF50' : '#FFA000' }
                    ]}>
                      <Text style={styles.statusText}>
                        {payment.status === 'completed' ? 'Completato' : 'In sospeso'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Floating Add Button */}
      <View style={styles.floatingButtonContainer}>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => navigation.navigate('AddPaymentMethod')}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  backArrowContainer: {
    paddingTop: 50,
    paddingLeft: 20,
    paddingBottom: 10,
    marginBottom: '10%',
  },
  backArrow: {
    position: 'absolute',
    top: 50,
    left: 20,
    borderWidth: 1,
    borderColor: '#1C4320',
    borderRadius: 24,
    padding: 8,
    marginTop: 15,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 24,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    padding: 15,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#2E714A',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1C4320',
  },
  addButtonText: {
    color: '#1C4320',
    fontWeight: '600',
    marginLeft: 5,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  methodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  methodDetails: {
    marginLeft: 15,
    flex: 1,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  methodNumber: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  expiryDate: {
    fontSize: 12,
    color: '#999',
  },
  moreButton: {
    padding: 5,
  },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  paymentDate: {
    fontSize: 14,
    color: '#666',
  },
  paymentAmount: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 20,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  addMethodButton: {
    marginTop: 10,
    borderRadius: 34,
  },
  floatingButtonContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
  floatingButton: {
    backgroundColor: '#1C4320',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});

export default PaymentsScreen;
