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
  fetchBNBStart,
  fetchBNBSuccess,
  fetchBNBFailure,
} from '../../store/slices/attractionSlice';
import { mockAttractionService } from '../../services/attractionService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const BNBScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredBNB, setFilteredBNB] = useState([]);
  const dispatch = useDispatch();
  const { bnb } = useSelector(state => state.attractions);
  const { t } = useTranslation();

  useEffect(() => {
    loadBNB();
  }, []);

  useEffect(() => {
    filterBNB();
  }, [searchQuery, bnb]);

  const loadBNB = async () => {
    setRefreshing(true);
    dispatch(fetchBNBStart());
    
    try {
      const result = await mockAttractionService.getBNB('Brindisi di Montagna');
      dispatch(fetchBNBSuccess(result.bnb));
    } catch (error) {
      dispatch(fetchBNBFailure(error.message));
    } finally {
      setRefreshing(false);
    }
  };

  const filterBNB = () => {
    if (!searchQuery) {
      setFilteredBNB(bnb);
      return;
    }

    const filtered = bnb.filter(item =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredBNB(filtered);
  };

  const renderBNBItem = ({ item }) => (
    <Card
      title={item.name}
      subtitle={item.location}
      description={item.description}
      price={item.price}
      onPress={() => navigation.navigate('Details', { 
        item: { ...item, type: 'bnb' } 
      })}
      actionText="PRENOTA"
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
            placeholder="Cerca B&B..."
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
          onPress={() => navigation.navigate('Map', { type: 'bnb' })}
        >
          <Ionicons name="map" size={20} color="#007AFF" />
          <Text style={styles.mapButtonText}>Mappa</Text>
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View style={styles.infoSection}>
        <Ionicons name="bed" size={24} color="#007AFF" />
        <View style={styles.infoText}>
          <Text style={styles.infoTitle}>Soggiorna a Brindisi di Montagna</Text>
          <Text style={styles.infoDescription}>
            Scopri i migliori Bed & Breakfast per il tuo soggiorno
          </Text>
        </View>
      </View>

      {/* B&B List */}
      {filteredBNB.length === 0 && !refreshing ? (
        <View style={styles.emptyState}>
          <Ionicons name="bed" size={64} color="#ccc" />
          <Text style={styles.emptyStateTitle}>
            {searchQuery ? 'Nessun risultato' : 'Nessun B&B'}
          </Text>
          <Text style={styles.emptyStateText}>
            {searchQuery 
              ? 'Prova a modificare i termini di ricerca'
              : 'Non sono stati trovati B&B'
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
          data={filteredBNB}
          renderItem={renderBNBItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadBNB} />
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
  infoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 10,
  },
  infoText: {
    flex: 1,
    marginLeft: 15,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  infoDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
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

export default BNBScreen;