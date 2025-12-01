import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { 
  fetchBookingsStart, 
  fetchBookingsSuccess, 
  fetchBookingsFailure,
  cancelBooking 
} from '../../store/slices/bookingSlice';
import { mockBookingService } from '../../services/bookingService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const BookingsScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('upcoming');
  const dispatch = useDispatch();
  const { bookings, loading } = useSelector(state => state.bookings);
  const { t } = useTranslation();

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    setRefreshing(true);
    dispatch(fetchBookingsStart());
    
    try {
      const result = await mockBookingService.getBookings();
      dispatch(fetchBookingsSuccess(result.bookings));
    } catch (error) {
      dispatch(fetchBookingsFailure(error.message));
      Alert.alert('Errore', 'Impossibile caricare le prenotazioni');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCancelBooking = (bookingId) => {
    Alert.alert(
      'Cancella Prenotazione',
      'Sei sicuro di voler cancellare questa prenotazione?',
      [
        { text: 'Annulla', style: 'cancel' },
        { 
          text: 'Cancella', 
          style: 'destructive',
          onPress: async () => {
            try {
              await mockBookingService.cancelBooking(bookingId);
              dispatch(cancelBooking(bookingId));
              Alert.alert('Successo', 'Prenotazione cancellata');
            } catch (error) {
              Alert.alert('Errore', error.message || 'Errore durante la cancellazione');
            }
          }
        },
      ]
    );
  };

  const filteredBookings = bookings.filter(booking => {
    if (!booking) return false;
    if (activeTab === 'upcoming') {
      return booking.status === 'confirmed';
    }
    return booking.status === 'cancelled' || booking.status === 'completed';
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return '#4CAF50';
      case 'cancelled':
        return '#FF3B30';
      case 'completed':
        return '#007AFF';
      default:
        return '#666';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'confirmed':
        return 'Confermata';
      case 'cancelled':
        return 'Cancellata';
      case 'completed':
        return 'Completata';
      default:
        return status;
    }
  };

  return (
    <View style={styles.container}>
      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.activeTabText]}>
            Prenotazioni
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
          <RefreshControl refreshing={refreshing} onRefresh={loadBookings} />
        }
      >
        {filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar" size={64} color="#ccc" />
            <Text style={styles.emptyStateTitle}>
              {activeTab === 'upcoming' ? 'Nessuna prenotazione' : 'Nessuna cronologia'}
            </Text>
            <Text style={styles.emptyStateText}>
              {activeTab === 'upcoming' 
                ? 'Non hai prenotazioni attive'
                : 'Non hai prenotazioni passate'
              }
            </Text>
            {activeTab === 'upcoming' && (
              <Button
                title="Esplora Attrazioni"
                onPress={() => navigation.navigate('Attractions')}
                style={styles.exploreButton}
              />
            )}
          </View>
        ) : (
          filteredBookings.map(booking => booking && (
            <Card
              key={booking.id}
              title={booking.serviceName}
              subtitle={`${booking.date} • ${booking.time}`}
              description={`${getStatusText(booking.status)} • ${booking.price}€`}
              onPress={() => navigation.navigate('Details', { 
                item: { 
                  id: booking.serviceId, 
                  name: booking.serviceName,
                  type: booking.serviceType 
                } 
              })}
              actionText={booking.status === 'confirmed' ? 'Cancella' : 'Dettagli'}
              onActionPress={() => {
                if (booking.status === 'confirmed') {
                  handleCancelBooking(booking.id);
                } else {
                  navigation.navigate('Details', { 
                    item: { 
                      id: booking.serviceId, 
                      name: booking.serviceName,
                      type: booking.serviceType 
                    } 
                  });
                }
              }}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    padding: 15,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#007AFF',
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
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 50,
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
  },
  exploreButton: {
    marginTop: 10,
    
  },
});

export default BookingsScreen;