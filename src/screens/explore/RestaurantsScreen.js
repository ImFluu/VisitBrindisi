import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  FlatList,
  Image,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import {
  fetchRestaurantsStart,
  fetchRestaurantsSuccess,
  fetchRestaurantsFailure,
} from '../../store/slices/attractionSlice';
import { mockAttractionService } from '../../services/attractionService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const RestaurantsScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const dispatch = useDispatch();
  const { restaurants } = useSelector(state => state.attractions);
  const { t } = useTranslation();

  useEffect(() => {
    loadRestaurants();
  }, []);

  useEffect(() => {
    filterRestaurants();
  }, [searchQuery, restaurants]);

  const loadRestaurants = async () => {
    setRefreshing(true);
    dispatch(fetchRestaurantsStart());
    
    try {
      const result = await mockAttractionService.getRestaurants('Brindisi di Montagna');
      dispatch(fetchRestaurantsSuccess(result.restaurants));
    } catch (error) {
      dispatch(fetchRestaurantsFailure(error.message));
    } finally {
      setRefreshing(false);
    }
  };

  const filterRestaurants = () => {
    if (!searchQuery) {
      setFilteredRestaurants(restaurants);
      return;
    }

    const filtered = restaurants.filter(restaurant =>
      restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      restaurant.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredRestaurants(filtered);
  };

  const handleViewMenu = (restaurant) => {
    navigation.navigate('Menu', { restaurant });
  };

  const handleViewOnMap = (restaurant) => {
    navigation.navigate('Map', { 
      type: 'restaurants',
      focusedItem: restaurant 
    });
  };

  const renderRestaurantItem = ({ item }) => (
    <Card
      title={item.name}
      subtitle={item.location}
      description={item.description}
      onPress={() => navigation.navigate('Details', { 
        item: { ...item, type: 'restaurant' } 
      })}
      actionText="VEDI MENU"
      onActionPress={() => handleViewMenu(item)}
    />
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cerca ristoranti..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          ) : null}
        </View>
        
        <TouchableOpacity
          style={styles.mapButton}
          onPress={() => navigation.navigate('Map', { type: 'restaurants' })}
        >
          <Ionicons name="map" size={20} color="#007AFF" />
          <Text style={styles.mapButtonText}>Mappa</Text>
        </TouchableOpacity>
      </View>

      {/* Featured Restaurant */}
      {filteredRestaurants.length > 0 && (
        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Ristorante in Evidenza</Text>
          <TouchableOpacity 
            style={styles.featuredCard}
            onPress={() => navigation.navigate('Details', { 
              item: { ...filteredRestaurants[0], type: 'restaurant' } 
            })}
          >
            <View style={styles.featuredContent}>
              <View style={styles.featuredText}>
                <Text style={styles.featuredTitle}>{filteredRestaurants[0].name}</Text>
                <Text style={styles.featuredSubtitle}>{filteredRestaurants[0].location}</Text>
                <Text style={styles.featuredDescription} numberOfLines={2}>
                  {filteredRestaurants[0].description}
                </Text>
              </View>
              <View style={styles.featuredActions}>
                <TouchableOpacity 
                  style={styles.menuButton}
                  onPress={() => handleViewMenu(filteredRestaurants[0])}
                >
                  <Text style={styles.menuButtonText}>MENÙ</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.mapIconButton}
                  onPress={() => handleViewOnMap(filteredRestaurants[0])}
                >
                  <Ionicons name="map" size={16} color="#007AFF" />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Restaurants List */}
      {filteredRestaurants.length === 0 && !refreshing ? (
        <View style={styles.emptyState}>
          <Ionicons name="restaurant" size={64} color="#ccc" />
          <Text style={styles.emptyStateTitle}>
            {searchQuery ? 'Nessun risultato' : 'Nessun ristorante'}
          </Text>
          <Text style={styles.emptyStateText}>
            {searchQuery 
              ? 'Prova a modificare i termini di ricerca'
              : 'Non sono stati trovati ristoranti'
            }
          </Text>
          {searchQuery && (
            <Button
              title="Azzera Ricerca"
              onPress={() => setSearchQuery('')}
              variant="outline"
              style={styles.resetButton}
            />
          )}
        </View>
      ) : (
        <FlatList
          data={searchQuery ? filteredRestaurants : filteredRestaurants.slice(1)}
          renderItem={renderRestaurantItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadRestaurants} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    paddingHorizontal: 10,
    marginRight: 10,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  mapButtonText: {
    color: '#007AFF',
    fontWeight: '600',
    marginLeft: 5,
    fontSize: 14,
  },
  featuredSection: {
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  featuredCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 15,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  featuredContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  featuredText: {
    flex: 1,
    marginRight: 15,
  },
  featuredTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  featuredSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  featuredDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
  },
  featuredActions: {
    alignItems: 'flex-end',
  },
  menuButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 8,
  },
  menuButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  mapIconButton: {
    padding: 4,
  },
  listContent: {
    padding: 15,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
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
  resetButton: {
    marginTop: 10,
  },
});

export default RestaurantsScreen;