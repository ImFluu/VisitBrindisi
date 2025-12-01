import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SectionList,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { addBooking } from '../../store/slices/bookingSlice';
import { bookingService } from '../../services/bookingService';
import Button from '../../components/ui/Button';

const MenuScreen = ({ route, navigation }) => {
  const { restaurant } = route.params;
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const menuSections = [
    {
      title: 'Antipasti',
      data: restaurant.menu?.antipasti || [
        { name: 'Antipasto della casa', price: 10, description: 'Selezione di salumi e formaggi locali' },
        { name: 'Bruschette miste', price: 8, description: 'Bruschette con pomodoro, funghi e olive' },
      ],
    },
    {
      title: 'Primi Piatti',
      data: restaurant.menu?.primi || [
        { name: 'Spaghetti alla carbonara', price: 12, description: 'Pasta con uova, pecorino, guanciale e pepe' },
        { name: 'Lasagne alla bolognese', price: 14, description: 'Pasta sfoglia con ragù, besciamella e parmigiano' },
      ],
    },
    {
      title: 'Secondi Piatti',
      data: restaurant.menu?.secondi || [
        { name: 'Bistecca alla griglia', price: 20, description: 'Tagliata di manzo con rucola e scaglie di parmigiano' },
        { name: 'Filetto di pesce', price: 18, description: 'Filetto di branzino con verdure grigliate' },
      ],
    },
    {
      title: 'Dolci',
      data: restaurant.menu?.dolci || [
        { name: 'Tiramisù', price: 6, description: 'Dolce al caffè con mascarpone e cacao' },
        { name: 'Panna cotta', price: 5, description: 'Panna cotta con salsa ai frutti di bosco' },
      ],
    },
    {
      title: 'Bevande',
      data: restaurant.menu?.bevande || [
        { name: 'Acqua naturale', price: 2, description: 'Bottiglia 1L' },
        { name: 'Vino della casa', price: 15, description: 'Bottiglia 75cl' },
      ],
    },
    {
      title: 'Menù Bambino',
      data: restaurant.menu?.bambino || [
        { name: 'Pasta al pomodoro', price: 8, description: 'Pasta con salsa di pomodoro' },
        { name: 'Cotoletta con patatine', price: 10, description: 'Cotoletta di pollo con patatine fritte' },
      ],
    },
  ];

  const availableDates = ['2024-01-15', '2024-01-16', '2024-01-17', '2024-01-18'];
  const availableTimes = restaurant.availableSlots || ['12:00', '13:00', '14:00', '20:00', '21:00'];

  const toggleItemSelection = (item) => {
    setSelectedItems(prev => {
      const isSelected = prev.some(selected => selected.name === item.name);
      if (isSelected) {
        return prev.filter(selected => selected.name !== item.name);
      } else {
        return [...prev, item];
      }
    });
  };

  const calculateTotal = () => {
    return selectedItems.reduce((total, item) => total + item.price, 0);
  };

  const handleReservation = async () => {
    if (!selectedDate || !selectedTime) {
      Alert.alert('Attenzione', 'Seleziona data e orario per la prenotazione');
      return;
    }

    if (selectedItems.length === 0) {
      Alert.alert('Attenzione', 'Seleziona almeno un piatto dal menù');
      return;
    }

    setLoading(true);
    try {
      const bookingData = {
        serviceId: restaurant.id,
        serviceName: restaurant.name,
        serviceType: 'restaurant',
        date: selectedDate,
        time: selectedTime,
        price: calculateTotal(),
        menuItems: selectedItems,
      };

      const result = await bookingService.createBooking(bookingData);
      dispatch(addBooking(result.booking));
      
      Alert.alert(
        'Prenotazione Confermata',
        `La tua prenotazione per ${restaurant.name} è stata confermata!\nTotale: ${calculateTotal()}€`,
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Bookings'),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Errore', error.message || 'Errore durante la prenotazione');
    } finally {
      setLoading(false);
    }
  };

  const renderMenuItem = ({ item, section }) => (
    <TouchableOpacity
      style={[
        styles.menuItem,
        selectedItems.some(selected => selected.name === item.name) && styles.selectedItem,
      ]}
      onPress={() => toggleItemSelection(item)}
    >
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemDescription}>{item.description}</Text>
        <Text style={styles.itemPrice}>{item.price}€</Text>
      </View>
      <View style={styles.itemSelection}>
        {selectedItems.some(selected => selected.name === item.name) ? (
          <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
        ) : (
          <Ionicons name="add-circle-outline" size={24} color="#ccc" />
        )}
      </View>
    </TouchableOpacity>
  );

  const renderSectionHeader = ({ section }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.restaurantName}>{restaurant.name}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Menu Sections */}
        <SectionList
          sections={menuSections}
          keyExtractor={(item, index) => item.name + index}
          renderItem={renderMenuItem}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled={false}
          scrollEnabled={false}
        />

        {/* Booking Section */}
        <View style={styles.bookingSection}>
          <Text style={styles.bookingTitle}>Prenota il tuo tavolo</Text>
          
          {/* Date Selection */}
          <View style={styles.selectionSection}>
            <Text style={styles.selectionLabel}>Data</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.selectionContainer}>
                {availableDates.map(date => (
                  <TouchableOpacity
                    key={date}
                    style={[
                      styles.selectionItem,
                      selectedDate === date && styles.selectedSelectionItem,
                    ]}
                    onPress={() => setSelectedDate(date)}
                  >
                    <Text style={[
                      styles.selectionText,
                      selectedDate === date && styles.selectedSelectionText,
                    ]}>
                      {new Date(date).toLocaleDateString('it-IT', { 
                        weekday: 'short',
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
            <Text style={styles.selectionLabel}>Orario</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.selectionContainer}>
                {availableTimes.map(time => (
                  <TouchableOpacity
                    key={time}
                    style={[
                      styles.selectionItem,
                      selectedTime === time && styles.selectedSelectionItem,
                    ]}
                    onPress={() => setSelectedTime(time)}
                  >
                    <Text style={[
                      styles.selectionText,
                      selectedTime === time && styles.selectedSelectionText,
                    ]}>
                      {time}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </ScrollView>

      {/* Footer with Total and Book Button */}
      {selectedItems.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalSection}>
            <Text style={styles.totalLabel}>Totale:</Text>
            <Text style={styles.totalAmount}>{calculateTotal()}€</Text>
          </View>
          <Button
            title={`PRENOTA (${calculateTotal()}€)`}
            onPress={() => navigation.navigate('Purchase', {
              item: restaurant,
              selectedDate,
              selectedTime,
              menuItems: selectedItems,
            })}
            loading={loading}
            disabled={loading || !selectedDate || !selectedTime}
            style={styles.bookButton}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 5,
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 34,
  },
  scrollView: {
    flex: 1,
  },
  sectionHeader: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  selectedItem: {
    backgroundColor: '#f8f9fa',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 18,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  itemSelection: {
    marginLeft: 10,
  },
  bookingSection: {
    padding: 20,
    backgroundColor: '#f8f9fa',
    marginTop: 20,
  },
  bookingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  selectionSection: {
    marginBottom: 20,
  },
  selectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  selectionContainer: {
    flexDirection: 'row',
  },
  selectionItem: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedSelectionItem: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  selectionText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  selectedSelectionText: {
    color: '#fff',
  },
  footer: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  bookButton: {
    marginTop: 0,
  },
});

export default MenuScreen;