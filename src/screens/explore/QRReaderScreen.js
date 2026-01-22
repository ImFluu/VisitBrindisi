import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect } from '@react-navigation/native';

const parseVideoId = (data) => {
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    if (Number.isFinite(Number(parsed.videoId))) {
      return Number(parsed.videoId);
    }
    if (Number.isFinite(Number(parsed.id))) {
      return Number(parsed.id);
    }
    return null;
  } catch (error) {
    const fallbackId = Number(data);
    return Number.isFinite(fallbackId) ? fallbackId : null;
  }
};

const QRReaderScreen = ({ navigation }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  useFocusEffect(
    useCallback(() => {
      setScanned(false);
    }, [])
  );

  const handleBarCodeScanned = async ({ data }) => {
    if (scanned) return;
    setScanned(true);
    const videoId = parseVideoId(data);

    if (!videoId) {
      Alert.alert('QR non valido', 'Codice non riconosciuto.');
      setScanned(false);
      return;
    }

    navigation.navigate('MainTabs', {
      screen: 'Attrazioni',
      params: {
        viewMode: 'list',
        showVideos: false,
        unlockVideoId: videoId,
      },
    });
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text>Richiesta permessi fotocamera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text>Permessi fotocamera negati.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Riprova</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.overlay}>
        <Text style={styles.title}>Scansiona il QR Code</Text>
        <Text style={styles.subtitle}>Inquadra il QR del percorso per sbloccare il video.</Text>
        {scanned && (
          <TouchableOpacity style={styles.button} onPress={() => setScanned(false)}>
            <Text style={styles.buttonText}>Scansiona di nuovo</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 16,
    borderRadius: 12,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  subtitle: {
    color: '#ddd',
    fontSize: 14,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  button: {
    marginTop: 16,
    backgroundColor: '#557129',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default QRReaderScreen;
