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
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import {
  fetchAttractionsStart,
  fetchAttractionsSuccess,
  fetchAttractionsFailure,
} from '../../store/slices/attractionSlice';
import { mockAttractionService } from '../../services/attractionService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const AttractionsScreen = ({ navigation, route }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredAttractions, setFilteredAttractions] = useState([]);
  const viewModeParam = route.params?.viewMode || 'map';
  const [viewMode, setViewMode] = useState(viewModeParam); // 'list' or 'map'
  const dispatch = useDispatch();
  const { attractions, loading } = useSelector(state => state.attractions);
  const { t } = useTranslation();

  useEffect(() => {
    loadAttractions();
  }, []);

  useEffect(() => {
    if (route.params?.viewMode) {
      setViewMode(route.params.viewMode);
    }
  }, [route.params?.viewMode]);

  useEffect(() => {
    filterAttractions();
  }, [searchQuery, attractions]);

  const loadAttractions = async () => {
    setRefreshing(true);
    dispatch(fetchAttractionsStart());
    
    try {
      const result = await mockAttractionService.getAttractions('Brindisi di Montagna');
      dispatch(fetchAttractionsSuccess(result.attractions));
    } catch (error) {
      dispatch(fetchAttractionsFailure(error.message));
    } finally {
      setRefreshing(false);
    }
  };

  const filterAttractions = () => {
    if (!searchQuery) {
      setFilteredAttractions(attractions);
      return;
    }

    const filtered = attractions.filter(attraction =>
      attraction.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      attraction.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredAttractions(filtered);
  };

  const renderAttractionItem = ({ item }) => (
    <Card
      title={item.name}
      subtitle={item.location}
      description={item.description}
      price={item.price}
      onPress={() => navigation.navigate('Details', { 
        item: { ...item, type: 'attraction' } 
      })}
      actionText={t('buy')}
    />
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchSection}>        
        {/* View Toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.viewButton, viewMode === 'list' && styles.activeViewButton]}
            onPress={() => setViewMode('list')}
          >
            <Ionicons 
              name="list" 
              size={20} 
              color={viewMode === 'list' ? '#007AFF' : '#666'} 
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewButton, viewMode === 'map' && styles.activeViewButton]}
            onPress={() => navigation.navigate('Map', { type: 'attractions', viewMode: 'map' })}
          >
            <Ionicons 
              name="map" 
              size={20} 
              color={viewMode === 'map' ? '#007AFF' : '#666'} 
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Results */}
      {filteredAttractions.length === 0 && !loading ? (
        <View style={styles.emptyState}>
          <Ionicons name="search" size={64} color="#ccc" />
          <Text style={styles.emptyStateTitle}>
            {searchQuery ? 'Nessun risultato' : 'Nessuna attrazione'}
          </Text>
          <Text style={styles.emptyStateText}>
            {searchQuery 
              ? 'Prova a modificare i termini di ricerca'
              : 'Non sono state trovate attrazioni'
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
          data={filteredAttractions}
          renderItem={renderAttractionItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadAttractions} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignContent: 'center',
    justifyContent: 'center',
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
    justifyContent: 'space-between',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 2,
  },
  viewButton: {
    padding: 8,
    borderRadius: 1,
  },
  activeViewButton: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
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

export default AttractionsScreen;