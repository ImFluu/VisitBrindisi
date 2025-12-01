import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  Share,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { addBooking } from '../../store/slices/bookingSlice';
import { bookingService } from '../../services/bookingService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../components/ui/Button';
// ...existing code...

const DetailsScreen = ({ route, navigation }) => {
  const { item } = route.params;
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);
  // helper: returns ISO date strings for today + next (count-1) days
  const getNextDates = (count = 14) => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < count; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      dates.push(d.toISOString());
    }
    return dates;
  };

  const availableDates = getNextDates(14);
  const availableTimes = item.availableSlots || ['10:00', '12:00', '14:00', '16:00'];

  const handleBooking = async () => {
    if (!selectedDate || !selectedTime) {
      Alert.alert(t('warning'), t('selectDateTime'));
      return;
    }

    setLoading(true);
    try {
      const bookingData = {
        serviceId: item.id,
        serviceName: item.name,
        serviceType: item.type,
        date: selectedDate,
        time: selectedTime,
        price: item.price || 0,
      };

      const result = await bookingService.createBooking(bookingData);
      dispatch(addBooking(result.booking));

      Alert.alert(
        t('bookingConfirmed'),
        t('bookingConfirmedMessage', { name: item.name }),
        [
          {
            text: t('ok'),
            onPress: () => navigation.navigate('Tickets'),
          },
        ]
      );
    } catch (error) {
      Alert.alert(t('error'), error.message || t('bookingError'));
    } finally {
      setLoading(false);
    }
  };

  const handleCall = () => {
    // Simulate phone call
    Alert.alert(t('call'), t('callPrompt', { name: item.name }), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('call'), onPress: () => Linking.openURL(`tel:${item.phone}`) },
    ]);
  };

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `Scopri ${item.name}!\n\n${item.description}\n\nPrezzo: ${item.type === 'bnb' ? `${item.price}€/notte` : `${item.price}€`}\n\nScarica l'app New Horizon per prenotare!`,
        title: `Condividi ${item.name}`,
      });
    } catch (error) {
      console.error('Errore nella condivisione:', error);
    }
  };

  const getIconName = (type) => {
    switch (type) {
      case 'attraction':
        return 'camera';
      case 'restaurant':
        return 'restaurant';
      case 'bnb':
        return 'bed';
      default:
        return 'location';
    }
  };

  return (
    <View style={styles.container}>
      {/* Fixed Back Button */}
      <View style={[styles.fixedBackContainer, { top: insets.top + 10 }]}>
        <TouchableOpacity
          style={styles.fixedBackButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Header Image */}
        <View style={styles.imageContainer}>
          <Image
            source={'../../assets/images/placheholder.jpg'}
            style={styles.image}
            resizeMode="cover"
          />
          {/* <TouchableOpacity style={styles.favoriteButton}>
            <Ionicons name="heart-outline" size={24} color="#fff" />
          </TouchableOpacity> */}
        </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Title and Basic Info */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>{item.name}</Text>
            {/* <Text style={styles.location}>
              <Ionicons name="location" size={16} color="#fff" />
              {item.location}
            </Text> */}
          </View>
          {item.price && (
            <View style={styles.priceContainer}>
              <Text style={styles.price}>
                {item.type === 'bnb' ? `${item.price}€/notte` : `${item.price}€`}
              </Text>
              <Text style={styles.priceLabel}>a persona</Text>
            </View>
          )}
          
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descrizione</Text>
          <Text style={styles.description}>{item.description}</Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.actions}>
          {/* <TouchableOpacity style={styles.actionButton} onPress={handleViewOnMap}>
            <Ionicons name="map" size={20} color="#007AFF" />
            <Text style={styles.actionText}>Mappa</Text>
          </TouchableOpacity> */}
          <TouchableOpacity style={styles.actionButton} onPress={handleCall}>
            <Ionicons name="call" size={20} color="#fff" />
            <Text style={styles.actionText}>Chiama</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Ionicons name="share-social" size={20} color="#fff" />
            <Text style={styles.actionText}>Condividi</Text>
          </TouchableOpacity>
        </View>

        {/* Booking Section */}
        {(item.type === 'attraction' || item.type === 'restaurant') && (
          <View style={styles.bookingSection}>
            <Text style={styles.bookingTitle}>Prenota</Text>

            {/* Date Selection */}
            <View style={styles.selectionSection}>
              <Text style={styles.selectionLabel}>Seleziona Data</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.selectionContainer}>
                  {availableDates.map(date => (
                    <TouchableOpacity
                      key={date}
                      style={[
                        styles.selectionItem,
                        selectedDate === date && styles.selectedItem,
                      ]}
                      onPress={() => setSelectedDate(date)}
                    >
                      <Text style={[
                        styles.selectionText,
                        selectedDate === date && styles.selectedText,
                      ]}>
                        {new Date(date).toLocaleDateString('it-IT', {
                          day: 'numeric',
                          month: 'short'
                        })}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Time Selection */}
            <View style={styles.selectionSection}>
              <Text style={styles.selectionLabel}>Seleziona Orario</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.selectionContainer}>
                  {availableTimes.map(time => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.selectionItem,
                        selectedTime === time && styles.selectedItem,
                      ]}
                      onPress={() => setSelectedTime(time)}
                    >
                      <Text style={[
                        styles.selectionText,
                        selectedTime === time && styles.selectedText,
                      ]}>
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Book Button */}
            <Button
              title={item.type === 'restaurant' ? 'PRENOTA TAVOLO' : 'ACQUISTA BIGLIETTO'}
              onPress={() => navigation.navigate('Purchase', {
                item,
                selectedDate,
                selectedTime,
                menuItems: null,
              })}
              loading={loading}
              disabled={loading || !selectedDate || !selectedTime}
              style={styles.bookButton}
            />
          </View>
        )}

        {/* Additional Info */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Informazioni</Text>
          <View style={styles.infoItem}>
            <Ionicons name="time" size={18} color="#666" />
            <Text style={styles.infoText}>Orari di apertura: 9:00 - 18:00</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="information-circle" size={18} color="#666" />
            <Text style={styles.infoText}>Accessibile ai disabili</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="car" size={18} color="#666" />
            <Text style={styles.infoText}>Parcheggio disponibile</Text>
          </View>
        </View>
      </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1c432067',
  },
  fixedBackContainer: {
    position: 'absolute',
    left: 10,
    zIndex: 10,
  },
  fixedBackButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    height: 250,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  favoriteButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  titleSection: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  location: {
    fontSize: 16,
    color: '#666',
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  priceLabel: {
    fontSize: 12,
    color: '#fff',
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  bookingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 25,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  actionButton: {
    alignItems: 'center',
    padding: 10,
  },
  actionText: {
    marginTop: 5,
    fontSize: 12,
    color: '#fff',
    fontWeight: '500',
  },
  bookingSection: {
    backgroundColor: '#557129c0',
    padding: 20,
    borderRadius: 12,
    marginBottom: 25,
  },
  selectionSection: {
    marginBottom: 20,

  },
  selectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 10,
  },
  selectionContainer: {
    flexDirection: 'row',
  },
  selectionItem: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedItem: {
    backgroundColor: '#1C4320',
    borderColor: '#1C4320',
  },
  selectionText: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
  },
  selectedText: {
    color: '#fff',
  },
  bookButton: {
    marginTop: 10,
  },
  infoSection: {
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: '#fff',
    marginLeft: 10,
  },
});

export default DetailsScreen;