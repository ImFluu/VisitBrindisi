import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ViewToggle = ({ value, onChange }) => {
  return (
    <View style={styles.container}>
      {/* Map on the left */}
      <TouchableOpacity
        style={[styles.button, value === 'map' && styles.active]}
        onPress={() => onChange('map')}
      >
        <Ionicons name="map" size={20} color={value === 'map' ? '#007AFF' : '#666'} />
      </TouchableOpacity>

      {/* List on the right */}
      <TouchableOpacity
        style={[styles.button, value === 'list' && styles.active]}
        onPress={() => onChange('list')}
      >
        <Ionicons name="list" size={20} color={value === 'list' ? '#007AFF' : '#666'} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 4,
  },
  button: {
    padding: 8,
    borderRadius: 6,
    marginHorizontal: 4,
  },
  active: {
    backgroundColor: '#fff',
    elevation: 2,
  },
});

export default ViewToggle;
