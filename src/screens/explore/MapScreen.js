import React, { useState, useEffect, useRef, useLayoutEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  FlatList,
  RefreshControl,
  Animated,
  Easing,
  Dimensions,
  Linking,
  Platform,
  Modal,
  Button,
} from 'react-native';
import { useSelector } from 'react-redux';
import Card from '../../components/ui/Card';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { Audio, Video, ResizeMode } from 'expo-av';
import MapView, { Marker, Callout } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import GOOGLE_MAPS_APIKEY from '../../config/maps';
import { useTutorial } from '../../context/TutorialContext';
import { VIDEO_POINTS, MOCK_DATA } from '../../utils/constants';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const MapScreen = ({ navigation }) => {
  const route = useRoute();
  const { type, fromTickets, selectedLocationId, autoNavigate, showVideos } = route.params || {};
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const offsetAnim = useRef(new Animated.Value(0)).current;
  const toggleAnim = useRef(new Animated.Value(0)).current;
  const filterAnim = useRef(new Animated.Value(0)).current;
  const sliderAnim = useRef(new Animated.Value(0)).current;
  const mapRef = useRef(null);
  const toggleButtonRef = useRef(null);
  const listButtonRef = useRef(null);
  const firstCardRef = useRef(null);
  const viewToggleRef = useRef(null);

  const { registerElement } = useTutorial();
  const { bookings } = useSelector(state => state.bookings);

  // Function to check if location has a used booking
  const hasUsedBooking = (location) => {
    return bookings.some(booking => booking.status === 'used' && booking.locationId === location.id);
  };

  // Register elements for tutorial
  useEffect(() => {
    if (listButtonRef.current) {
      registerElement('viewMode', listButtonRef);
    }
    if (viewMode === 'list' && toggleButtonRef.current) {
      registerElement('filterButton', toggleButtonRef);
    }
  }, [registerElement, viewMode, isNavigating]);

  // Register firstCard when it becomes available
  useLayoutEffect(() => {
    if (firstCardRef.current && viewMode === 'list') {
      registerElement('firstCard', firstCardRef);
    }
  }, [registerElement, viewMode]);
  const TOGGLE_HEIGHT = 48;
  const DROPDOWN_HEIGHT = 56;
  const SHOW_FILTERS = false; // Set to true to show filters

  const normalizeLocation = (item, fallbackType) => ({
    id: item.id,
    key: `${item.type || fallbackType}-${item.id}`,
    name: item.name,
    type: item.type || fallbackType,
    address: item.address || item.location || '',
    description: item.description || '',
    price: item.price ? String(item.price) : '',
    latitude: item.latitude || item.coordinates?.latitude,
    longitude: item.longitude || item.coordinates?.longitude,
  });

  // Locations usate nel ListView (e sulla mappa): sostituisci con i dati reali da API/store se disponibile
  const locations = useMemo(() => {
    const attractions = (MOCK_DATA?.ATTRACTIONS || []).map(attr => normalizeLocation(attr, 'attraction'));
    const restaurants = (MOCK_DATA?.RESTAURANTS || []).map(rest => normalizeLocation(rest, 'restaurant'));
    const bnbList = (MOCK_DATA?.BNB || []).map(bnbItem => normalizeLocation(bnbItem, 'bnb'));
    const all = [
      ...attractions,
      ...restaurants,
      ...bnbList,
    ];
    return all.filter(loc => loc.latitude && loc.longitude);
  }, []);

  const getInitialRegion = () => {
    return {
      latitude: 40.609713, // Brindisi di Montagna (Basilicata)
      longitude: 15.938939,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    };
  };

  const [currentLocation, setCurrentLocation] = useState(null);
  const [filterType, setFilterType] = useState(type || 'all');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [viewMode, setViewMode] = useState(fromTickets ? 'list' : 'map');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [dropdownHeight, setDropdownHeight] = useState(DROPDOWN_HEIGHT);
  const [filterButtonWidths, setFilterButtonWidths] = useState([0, 0, 0, 0]);
  const [currentRegion, setCurrentRegion] = useState(getInitialRegion());
  const [isNavigating, setIsNavigating] = useState(false);
  const [destination, setDestination] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [locationUpdates, setLocationUpdates] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showRoutePreview, setShowRoutePreview] = useState(false);
  const [previewDestination, setPreviewDestination] = useState(null);
  const [pendingNavigation, setPendingNavigation] = useState(false);
  const [requestingLocation, setRequestingLocation] = useState(false);
  const [showVideoPoints, setShowVideoPoints] = useState(!!showVideos);

  const VideoPointCard = ({ item }) => {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const [showVideo, setShowVideo] = useState(false);
    const IOS_INTERRUPTION_MODE = Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX ?? 1;
    const ANDROID_INTERRUPTION_MODE = Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX ?? 1;

    const ensureAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: false,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: false,
          playThroughEarpieceAndroid: false,
          interruptionModeIOS: IOS_INTERRUPTION_MODE,
          interruptionModeAndroid: ANDROID_INTERRUPTION_MODE,
        });
      } catch (error) {
        // ignore
      }
    };

    const handlePlay = async () => {
      try {
        if (!videoRef.current) return;
        await ensureAudio();
        const status = await videoRef.current.getStatusAsync();
        if (!status.isLoaded) {
          await videoRef.current.loadAsync(
            item.video,
            { shouldPlay: true, isMuted: false, volume: 1.0, rate: 1.0, positionMillis: 0 },
            true
          );
        } else {
          await videoRef.current.playFromPositionAsync(0);
        }
        setShowVideo(true); // mostra il video solo quando è pronto a partire
        // Su Android presentFullscreenPlayer genera errore: abilitalo solo su iOS
        if (Platform.OS === 'ios' && videoRef.current.presentFullscreenPlayer) {
          await videoRef.current.presentFullscreenPlayer();
        }
        setIsPlaying(true);
      } catch (error) {
        Alert.alert('Errore', 'Impossibile riprodurre il video.');
      }
    };

    useEffect(() => {
      return () => {
        if (videoRef.current) {
          videoRef.current.unloadAsync().catch(() => {});
        }
      };
    }, []);

    return (
      <TouchableOpacity style={styles.videoCard} onPress={handlePlay} activeOpacity={0.9}>
        <Video
          ref={videoRef}
          source={item.video}
          style={[styles.videoCardPlayer, !showVideo && styles.hiddenVideo]}
          resizeMode={ResizeMode.CONTAIN}
          useNativeControls={false}
          isMuted={false}
          volume={1.0}
          shouldPlay={false}
          onLoad={() => {
            setIsLoaded(true);
          }}
          onError={() => Alert.alert('Errore', 'Non è stato possibile riprodurre il video.')}
          onPlaybackStatusUpdate={(status) => {
            setIsPlaying(status.isPlaying);
            if (status.didJustFinish || status.isPlaying === false) {
              setShowVideo(false);
            }
          }}
        />
        <View style={styles.videoCardOverlay}>
          <Ionicons
            name={isPlaying ? 'pause-circle' : 'play-circle'}
            size={40}
            color="#6B7C4A"
          />
          <Text style={styles.videoCardTitle}>{item.title}</Text>
          <Text style={styles.videoCardDesc}>{item.description}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Initialize filter animation
  useEffect(() => {
    Animated.timing(filterAnim, {
      toValue: 0,
      duration: 0,
      useNativeDriver: false,
    }).start();
  }, []);

  // Hide header
  useEffect(() => {
    if (!navigation) return;
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // Update viewMode from route params
  useEffect(() => {
    if (route.params?.viewMode) {
      setViewMode(route.params.viewMode);
    }
    if (route.params?.showVideos) {
      setShowVideoPoints(true);
    }
  }, [route.params?.viewMode]);

  // Handle selectedLocationId and autoNavigate from route params
  useEffect(() => {
    if (!selectedLocationId) return;

    const normalizedId = typeof selectedLocationId === 'string'
      ? parseInt(selectedLocationId, 10)
      : selectedLocationId;

  const location = locations.find(
      loc =>
        loc.id === normalizedId ||
        loc.id === selectedLocationId ||
        loc.id.toString() === String(selectedLocationId)
    );

    if (location) {
      setSelectedLocation(location);
      if (autoNavigate) {
        setPendingNavigation(true);
        if (!currentLocation) {
          requestCurrentLocation({ alertOnError: false });
        }
      } else {
        setShowLocationModal(true);
      }
    } else {
      Alert.alert('Luogo non trovato', 'Non è stato possibile trovare la destinazione del ticket.');
    }
  }, [selectedLocationId, autoNavigate, locations, currentLocation]);

  // Trigger automatic navigation only when location and GPS are ready
  useEffect(() => {
    if (pendingNavigation && selectedLocation && currentLocation && !isNavigating) {
      startNavigation(selectedLocation);
      setPendingNavigation(false);
    }
  }, [pendingNavigation, selectedLocation, currentLocation, isNavigating]);



  // Animate toggle when viewMode changes
  useEffect(() => {
    const toValue = viewMode === 'map' ? 0 : 1;
    Animated.timing(toggleAnim, {
      toValue,
      duration: 260,
      useNativeDriver: false,
      easing: Easing.bezier(0, 0, 0, 0.88),
    }).start();
  }, [viewMode, toggleAnim]);

  // Toggle filters animation
  const toggleFilters = () => {
    const toValue = filtersExpanded ? 0 : (dropdownHeight + 10);
    Animated.timing(offsetAnim, {
      toValue,
      duration: 180,
      useNativeDriver: true,
      easing: Easing.bezier(0, 0, 0, 0.88)
    }).start();
    setFiltersExpanded(prev => !prev);
  };

  // const getFilterIndex = (type) => {
  //   if (type === 'all') return 0;
  //   if (type === 'attractions') return 1;
  //   if (type === 'restaurants') return 2;
  //   if (type === 'bnb') return 3;
  //   return 0;
  // };

  // Sample locations data
  // const locations = [
  //   {
  //     id: 1,
  //     name: 'Castello Fittipaldi',
  //     type: 'attraction',
  //     address: 'Piazza Castello, 85010 Brindisi di Montagna PZ',
  //     description: 'Antico castello medievale con ricca storia',
  //     phone: '+39 0972 238 511',
  //     price: '10',
  //     latitude: 40.6077609,
  //     longitude: 15.9391058,
  //   },
  //   {
  //     id: 2,
  //     name: 'Lottino Spirits',
  //     type: 'restaurant',
  //     address: 'Via Enrico de Nicola, 40, 85050 Tito PZ',
  //     description: 'Distilleria e cocktail bar locale',
  //     phone: '+39 000 000 0000',
  //     price: '€€',
  //     latitude: 40.6056579,
  //     longitude: 15.6950411,
  //   },
  // ];

  // Filter locations based on type
  const filteredLocations = locations.filter(loc => {
    if (!filterType || filterType === 'all') return true;
    if (filterType === 'attractions') return loc.type === 'attraction';
    if (filterType === 'restaurants') return loc.type === 'restaurant';
    if (filterType === 'bnb') return loc.type === 'bnb';
    return true;
  });

  const requestCurrentLocation = async ({ alertOnError = true } = {}) => {
    try {
      setRequestingLocation(true);
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        Alert.alert(
          'GPS disattivato',
          'Attiva la posizione sul dispositivo e riprova.'
        );
        return false;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permesso negato', 'Permesso di accesso alla posizione negato');
        return false;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setCurrentLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      return true;
    } catch (error) {
      console.warn('Errore ottenendo la posizione:', error);
      if (alertOnError) {
        Alert.alert(
          'Posizione non disponibile',
          'Impossibile ottenere la posizione corrente. Verifica permessi e GPS e riprova.'
        );
      }
      return false;
    } finally {
      setRequestingLocation(false);
    }
  };

  // Request location permission and get current location
  useEffect(() => {
    requestCurrentLocation({ alertOnError: false });
  }, []);

  // Start location updates when navigating
  useEffect(() => {
    let subscription = null;

    if (isNavigating) {
      // Start watching position updates
      subscription = Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000,
          distanceInterval: 10,
        },
        (location) => {
          setCurrentLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.001,
            longitudeDelta: 0.001,
          });
        }
      );
    }

    return () => {
      if (subscription) {
        subscription.then(sub => sub && sub.remove());
      }
    };
  }, [isNavigating]);

  // Filter locations by search query
  const filteredBySearch = filteredLocations.filter(loc => {
    if (!searchQuery) return true;
    return (
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Refresh function
  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  };

  // Calculate distance between two points
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance;
  };

  // Center map on user location
  const centerOnUserLocation = () => {
    if (currentLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        ...currentLocation,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    }
  };

  // Start navigation to location (for map view - show route on map)
  const startNavigation = async (location) => {
    if (!currentLocation) {
      setPendingNavigation(true);
      await requestCurrentLocation({ alertOnError: false });
      return;
    }

    // Calculate distance to determine mode
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      location.latitude,
      location.longitude
    );

    // Usa navigazione a piedi solo se la distanza è entro 3km, altrimenti auto
    const mode = distance <= 3 ? 'WALKING' : 'DRIVING';

    // Set navigation state with initial data
    setIsNavigating(true);
    setDestination(location);
    setRouteInfo({
      mode,
      distance,
      duration: null,
      coordinates: []
    });

    // Center map on route
    if (mapRef.current) {
      const midLat = (currentLocation.latitude + location.latitude) / 2;
      const midLng = (currentLocation.longitude + location.longitude) / 2;
      const latDelta = Math.abs(currentLocation.latitude - location.latitude) * 1.5;
      const lngDelta = Math.abs(currentLocation.longitude - location.longitude) * 1.5;

      mapRef.current.animateToRegion({
        latitude: midLat,
        longitude: midLng,
        latitudeDelta: latDelta || 0.01,
        longitudeDelta: lngDelta || 0.01,
      }, 1000);
    }
  };

  // Check available navigation apps
  const checkAvailableApps = async () => {
    const apps = [];
    if (Platform.OS === 'ios') {
      apps.push({ name: 'Maps', scheme: 'maps://' });
      if (await Linking.canOpenURL('comgooglemaps://')) {
        apps.push({ name: 'Google Maps', scheme: 'comgooglemaps://' });
      }
    } else {
      if (await Linking.canOpenURL('geo:')) {
        apps.push({ name: 'Google Maps', scheme: 'geo:' });
      }
    }
    return apps;
  };

  // Open navigation app
  const openNavigationApp = (scheme, destination, mode = 'DRIVING') => {
    let url = '';

    if (scheme === 'comgooglemaps://') {
      url = `comgooglemaps://?daddr=${destination.latitude},${destination.longitude}&directionsmode=${mode}&zoom=14`;
    } else if (scheme === 'waze://') {
      url = `waze://?ll=${destination.latitude},${destination.longitude}&navigate=yes`;
    } else if (scheme === 'maps://') {
      const dirflg = mode === 'driving' ? 'd' : 'w';
      url = `maps://?daddr=${destination.latitude},${destination.longitude}&dirflg=${dirflg}`;
    } else if (scheme === 'geo:') {
      url = `geo:${destination.latitude},${destination.longitude}`;
    }

    Linking.openURL(url).catch(err => {
      Alert.alert('Errore', 'Impossibile aprire l\'app di navigazione selezionata.');
    });
  };

  // Stop navigation
  const stopNavigation = () => {
    Alert.alert(
      'Navigazione Fermata',
      'La navigazione è stata interrotta.',
      [{
        text: 'OK', onPress: () => {
          setIsNavigating(false);
          setDestination(null);
          setRouteInfo(null);
          setPendingNavigation(false);
        }
      }]
    );
  };

  // Handle directions ready
  const onDirectionsReady = (result) => {
    setRouteInfo(prev => ({
      ...prev,
      distance: result.distance,
      duration: result.duration,
      coordinates: result.coordinates
    }));
  };

  // Handle directions error
  const onDirectionsError = (errorMessage) => {
    console.log('Directions error:', errorMessage);
    Alert.alert(
      'Errore nel calcolo del percorso',
      'Impossibile calcolare il percorso. Verifica la tua connessione internet.',
      [{ text: 'OK' }]
    );
  };

  // Calculate real-time distance to destination
  const calculateRealTimeDistance = () => {
    if (!currentLocation || !destination) return null;

    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      destination.latitude,
      destination.longitude
    );

    return distance < 1 ? (distance * 1000).toFixed(0) + 'm' : distance.toFixed(2) + 'km';
  };

  // Calculate estimated arrival time
  const calculateETA = () => {
    if (!routeInfo || !routeInfo.duration) return null;

    const now = new Date();
    const arrivalTime = new Date(now.getTime() + routeInfo.duration * 60000);
    return arrivalTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getModeLabel = () => {
    if (routeInfo?.mode === 'WALKING') return 'Camminando';
    if (routeInfo?.mode === 'DRIVING') return 'In auto';
    return null;
  };

  // Handle marker press
  const handleMarkerPress = (location) => {
    setSelectedLocation(location);
    setShowLocationModal(true);
  };

  // Handle details press
  const handleDetailsPress = () => {
    if (selectedLocation) {
      setShowLocationModal(false);
      setTimeout(() => {
        navigation.navigate('Details', {
          item: { ...selectedLocation, type: selectedLocation.type }
        });
      }, 300);
    }
  };

  // Handle navigate press
  const handleNavigatePress = () => {
    if (selectedLocation) {
      if (!hasUsedBooking(selectedLocation)) {
        Alert.alert(
          'Biglietto non acquistato',
          'Devi acquistare un biglietto utilizzato per questa location.',
          [
            { text: 'Annulla', style: 'cancel' },
            {
              text: 'Acquista biglietto',
              onPress: () => {
                setShowLocationModal(false);
                navigation.navigate('Details', {
                  item: { ...selectedLocation, type: selectedLocation.type }
                });
              }
            }
          ]
        );
        return;
      }
      setShowLocationModal(false);
      setTimeout(() => {
        if (!currentLocation) {
          setPendingNavigation(true);
          requestCurrentLocation({ alertOnError: false });
        } else {
          startNavigation(selectedLocation);
        }
      }, 300);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top View Toggle */}
      <View style={[styles.topToggleContainer, { top: (insets.top || 0) + 12 }]} pointerEvents="box-none">
        <View style={styles.viewToggle}>
          <Animated.View
            style={[
              styles.slider,
              {
                transform: [
                  {
                    translateX: toggleAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 48],
                    }),
                  },
                ],
              },
            ]}
          />
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => setViewMode('map')}
          >
            <Ionicons name="map" size={20} color={viewMode === 'map' ? '#fff' : '#ffffff94'} />
          </TouchableOpacity>
          <TouchableOpacity
            ref={listButtonRef}
            style={styles.viewButton}
            onPress={() => setViewMode('list')}
          >
            <Ionicons name="list" size={20} color={viewMode === 'list' ? '#fff' : '#ffffff94'} />
          </TouchableOpacity>
        </View>

        {/* Filter Icon for List View */}
        {viewMode === 'list' && SHOW_FILTERS && (
          <TouchableOpacity ref={toggleButtonRef} testID="toggleButton" style={styles.filterIconTopRight} onPress={toggleFilters}>
            <Ionicons name="filter" size={20} color="#ffffff94" />
          </TouchableOpacity>
        )}
      </View>

      {/* Navigation Banner */}
      {isNavigating && destination && (
        <View style={styles.navigationBanner}>
          <View style={styles.navigationInfo}>
            <Ionicons name="navigate" size={24} color="#fff" />
            <View style={styles.navigationDetails}>
              <Text style={styles.navigationText}>Navigando verso: {destination.name}</Text>
              <View style={styles.navigationStats}>
                {getModeLabel() && (
                  <Text style={styles.navigationStat}>
                    Modalità: {getModeLabel()}
                  </Text>
                )}
                {routeInfo && (
                  <>
                    <Text style={styles.navigationStat}>
                      Distanza: {routeInfo.distance ? routeInfo.distance.toFixed(1) + ' km' : 'Calcolando...'}
                    </Text>
                    <Text style={styles.navigationStat}>
                      Tempo:
                      {routeInfo.duration ? (() => {
                        const hours = Math.floor(routeInfo.duration / 60);
                        const minutes = Math.round(routeInfo.duration % 60);
                        if (hours > 0) {
                          return `${hours}h ${minutes}min`;
                        } else {
                          return `${minutes}min`;
                        }
                      })() : 'Calcolando...'}
                      {/* {routeInfo.duration ? Math.round(routeInfo.duration) + 'h' : 'Calcolando...'} */}
                    </Text>
                    <Text style={styles.navigationStat}>
                      Arrivo: {calculateETA() || 'Calcolando...'}
                    </Text>
                  </>
                )}
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={stopNavigation} style={styles.stopButton}>
            <Ionicons name="close-circle" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        {viewMode === 'map' ? (
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={getInitialRegion()}
            showsUserLocation={true}
            showsMyLocationButton={false}
            showsCompass={true}
            showsScale={true}
            mapType="standard"
            provider={MapView.PROVIDER_GOOGLE}
            onRegionChangeComplete={(region) => setCurrentRegion(region)}
          >
            {/* Markers for locations */}
            {filteredLocations.map(location => (
              <Marker
                key={location.key || `${location.type}-${location.id}`}
                coordinate={{
                  latitude: location.latitude,
                  longitude: location.longitude,
                }}
                pinColor={
                  location.type === 'attraction' ? '#007AFF' :
                    location.type === 'restaurant' ? '#28a745' : '#dc3545'
                }
                onPress={() => handleMarkerPress(location)}
              />
            ))}

            {/* Navigation Route using Google Maps Directions */}
            {isNavigating && destination && currentLocation && (
              <MapViewDirections
                origin={currentLocation}
                destination={{
                  latitude: destination.latitude,
                  longitude: destination.longitude,
                }}
                apikey={GOOGLE_MAPS_APIKEY}
                strokeWidth={5}
                strokeColor="#2E714A"
                mode={routeInfo?.mode || 'DRIVING'}
                onReady={onDirectionsReady}
                onError={onDirectionsError}
              />
            )}
          </MapView>
        ) : (
          // List View
          <View style={[
            styles.listContainer,
            showVideoPoints && styles.videoListBackground
          ]}>
            <Animated.View style={{ flex: 1, transform: [{ translateY: offsetAnim }] }}>
              {showVideoPoints ? (
                <FlatList
                  data={VIDEO_POINTS}
                  keyExtractor={item => item.id.toString()}
                  renderItem={({ item }) => (
                    <VideoPointCard item={item} />
                  )}
                  contentContainerStyle={[styles.listContent, {
                    paddingTop: (insets.top || 0) + 12 + TOGGLE_HEIGHT + 16,
                    paddingBottom: 20
                  }]}
                  showsVerticalScrollIndicator={false}
                />
              ) : bookings.some(b => b.status === 'used') ? (
                <FlatList
                  data={filteredBySearch}
                  keyExtractor={item => item.key || `${item.type}-${item.id}`}
                  renderItem={({ item, index }) => (
                    <Card
                      ref={index === 0 ? firstCardRef : null}
                      testID={index === 0 ? 'firstCard' : undefined}
                      title={item.name}
                      subtitle={item.address}
                      description={item.description}
                      onPress={() => navigation.navigate('Details', { item: { ...item, type: item.type } })}
                      actionText="VEDI DETTAGLI"
                      showPointer={index === 0}
                    />
                  )}
                  contentContainerStyle={[styles.listContent, {
                    paddingTop: (insets.top || 0) + 12 + TOGGLE_HEIGHT + 16,
                    paddingBottom: 20
                  }]}
                  refreshControl={
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={onRefresh}
                      colors={['#2E714A']}
                    />
                  }
                  showsVerticalScrollIndicator={false}
                />
              ) : (
                <View style={styles.lockedListContainer}>
                  <Ionicons name="lock-closed" size={52} color="#ffffff" />
                  <Text style={styles.lockedTitle}>Percorsi bloccati</Text>
                  <Text style={styles.lockedSubtitle}>
                    Per vedere i punti, acquista e utilizza prima un ticket.
                  </Text>
                </View>
              )}
            </Animated.View>
          </View>
        )}
      </View>

      {/* Location Modal */}
      <Modal
        visible={showLocationModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowLocationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedLocation && (
              <>
                <Text style={styles.modalTitle}>{selectedLocation.name}</Text>
                <Text style={styles.modalAddress}>{selectedLocation.address}</Text>
                <Text style={styles.modalDescription}>{selectedLocation.description}</Text>
                <Text style={styles.modalPrice}>{selectedLocation.price}</Text>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.detailsButton]}
                    onPress={handleDetailsPress}
                  >
                    <Ionicons name="information-circle" size={18} color="#fff" />
                    <Text style={styles.modalButtonText}>Dettagli</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.navigateButton]}
                    onPress={handleNavigatePress}
                  >
                    <Ionicons name="navigate" size={18} color="#fff" />
                    <Text style={styles.modalButtonText}>Naviga</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowLocationModal(false)}
                >
                  <Text style={styles.closeButtonText}>Chiudi</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Location Button */}
      {viewMode === 'map' && (
        <TouchableOpacity
          style={[
            styles.locateButton,
            !SHOW_FILTERS && styles.locateButtonNoFilters
          ]}
          onPress={centerOnUserLocation}
        >
          <Ionicons name="locate" size={24} color="#2E714A" />
        </TouchableOpacity>
      )}

      {/* Filters for Map View */}
      {viewMode === 'map' && SHOW_FILTERS ? (
        <View style={styles.filtersContainer} pointerEvents="box-none">
          <View style={styles.filtersInner}>
            <Animated.View
              style={[
                styles.filterSlider,
                {
                  width: filterAnim.interpolate({
                    inputRange: [0, 1, 2, 3],
                    outputRange: filterButtonWidths
                  }),
                  transform: [{
                    translateX: filterAnim.interpolate({
                      inputRange: [0, 1, 2, 3],
                      outputRange: [
                        0,
                        filterButtonWidths[0] + 8,
                        filterButtonWidths[0] + 8 + filterButtonWidths[1] + 8,
                        filterButtonWidths[0] + 8 + filterButtonWidths[1] + 8 + filterButtonWidths[2] + 8
                      ]
                    })
                  }]
                }
              ]}
            />
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => {
                const index = getFilterIndex('all');
                Animated.timing(filterAnim, {
                  toValue: index,
                  duration: 220,
                  useNativeDriver: false,
                  easing: Easing.bezier(0, 0, 0, 0.88)
                }).start();
                setFilterType('all');
              }}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                setFilterButtonWidths(prev => [w, prev[1], prev[2], prev[3]]);
              }}
            >
              <Text style={filterType === 'all' ? styles.filterActiveText : styles.filterText}>
                Tutti
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => {
                const index = getFilterIndex('attractions');
                Animated.timing(filterAnim, {
                  toValue: index,
                  duration: 220,
                  useNativeDriver: false,
                  easing: Easing.bezier(0, 0, 0, 0.88)
                }).start();
                setFilterType('attractions');
              }}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                setFilterButtonWidths(prev => [prev[0], w, prev[2], prev[3]]);
              }}
            >
              <Text style={filterType === 'attractions' ? styles.filterActiveText : styles.filterText}>
                Attrazioni
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => {
                const index = getFilterIndex('restaurants');
                Animated.timing(filterAnim, {
                  toValue: index,
                  duration: 220,
                  useNativeDriver: false,
                  easing: Easing.bezier(0, 0, 0, 0.88)
                }).start();
                setFilterType('restaurants');
              }}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                setFilterButtonWidths(prev => [prev[0], prev[1], w, prev[3]]);
              }}
            >
              <Text style={filterType === 'restaurants' ? styles.filterActiveText : styles.filterText}>
                Ristoranti
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => {
                const index = getFilterIndex('bnb');
                Animated.timing(filterAnim, {
                  toValue: index,
                  duration: 220,
                  useNativeDriver: false,
                  easing: Easing.bezier(0, 0, 0, 0.88)
                }).start();
                setFilterType('bnb');
              }}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                setFilterButtonWidths(prev => [prev[0], prev[1], prev[2], w]);
              }}
            >
              <Text style={filterType === 'bnb' ? styles.filterActiveText : styles.filterText}>
                B&B
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
      {viewMode !== 'map' && SHOW_FILTERS ? (
        // Filters for List View (Dropdown)
        <View style={[styles.filtersDropdownContainer, { top: (insets.top || 0) + 12 + TOGGLE_HEIGHT + 10 }]} pointerEvents="box-none">
          {filtersExpanded && (
            <View
              style={styles.filtersInner}
              onLayout={e => {
                const h = e.nativeEvent.layout.height;
                if (h && h !== dropdownHeight) setDropdownHeight(h);
              }}
            >
              <Animated.View
                style={[
                  styles.filterSlider,
                  {
                    width: filterAnim.interpolate({
                      inputRange: [0, 1, 2, 3],
                      outputRange: filterButtonWidths
                    }),
                    transform: [{
                      translateX: filterAnim.interpolate({
                        inputRange: [0, 1, 2, 3],
                        outputRange: [
                          0,
                          filterButtonWidths[0] + 8,
                          filterButtonWidths[0] + 8 + filterButtonWidths[1] + 8,
                          filterButtonWidths[0] + 8 + filterButtonWidths[1] + 8 + filterButtonWidths[2] + 8
                        ]
                      })
                    }]
                  }
                ]}
              />
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => {
                  const index = getFilterIndex('all');
                  Animated.timing(filterAnim, {
                    toValue: index,
                    duration: 220,
                    useNativeDriver: false,
                    easing: Easing.bezier(0, 0, 0, 0.88)
                  }).start();
                  setFilterType('all');
                }}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  setFilterButtonWidths(prev => [w, prev[1], prev[2], prev[3]]);
                }}
              >
                <Text style={filterType === 'all' ? styles.filterActiveText : styles.filterText}>
                  Tutti
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => {
                  const index = getFilterIndex('attractions');
                  Animated.timing(filterAnim, {
                    toValue: index,
                    duration: 220,
                    useNativeDriver: false,
                    easing: Easing.bezier(0, 0, 0, 0.88)
                  }).start();
                  setFilterType('attractions');
                }}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  setFilterButtonWidths(prev => [prev[0], w, prev[2], prev[3]]);
                }}
              >
                <Text style={filterType === 'attractions' ? styles.filterActiveText : styles.filterText}>
                  Attrazioni
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => {
                  const index = getFilterIndex('restaurants');
                  Animated.timing(filterAnim, {
                    toValue: index,
                    duration: 220,
                    useNativeDriver: false,
                    easing: Easing.bezier(0, 0, 0, 0.88)
                  }).start();
                  setFilterType('restaurants');
                }}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  setFilterButtonWidths(prev => [prev[0], prev[1], w, prev[3]]);
                }}
              >
                <Text style={filterType === 'restaurants' ? styles.filterActiveText : styles.filterText}>
                  Ristoranti
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => {
                  const index = getFilterIndex('bnb');
                  Animated.timing(filterAnim, {
                    toValue: index,
                    duration: 220,
                    useNativeDriver: false,
                    easing: Easing.bezier(0, 0, 0, 0.88)
                  }).start();
                  setFilterType('bnb');
                }}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  setFilterButtonWidths(prev => [prev[0], prev[1], prev[2], w]);
                }}
              >
                <Text style={filterType === 'bnb' ? styles.filterActiveText : styles.filterText}>
                  B&B
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C4320',
  },
  map: {
    flex: 1,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalAddress: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 16,
    color: '#555',
    marginBottom: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  modalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    flex: 1,
    justifyContent: 'center',
  },
  detailsButton: {
    backgroundColor: '#6c757d',
  },
  navigateButton: {
    backgroundColor: '#21A33B',
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
    fontSize: 16,
  },
  closeButton: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 16,
  },
  // Top Toggle Styles
  topToggleContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#1c4320a8',
    borderRadius: 24,
    padding: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 6,
    position: 'relative',
  },
  viewButton: {
    padding: 8,
    borderRadius: 24,
    marginHorizontal: 6,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slider: {
    position: 'absolute',
    top: 4,
    left: 10,
    width: 36,
    height: 36,
    backgroundColor: '#557129',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  filterIconTopRight: {
    position: 'absolute',
    right: 18,
    top: 4,
    backgroundColor: '#1C4320',
    padding: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 4,
  },
  // Navigation Banner Styles
  navigationBanner: {
    position: 'absolute',
    top: 100,
    left: 20,
    right: 20,
    backgroundColor: '#1C4320',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 999,
    elevation: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginTop: 12,
  },
  navigationInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  navigationDetails: {
    flex: 1,
    marginLeft: 12,
  },
  navigationText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
  },
  navigationStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  navigationStat: {
    color: '#fff',
    fontSize: 12,
    marginRight: 12,
    opacity: 0.9,
  },
  stopButton: {
    padding: 4,
  },
  // List View Styles
  listContainer: {
    flex: 1,
    backgroundColor: '#ffffff94',
  },
  videoListBackground: {
    backgroundColor: '#1C4320',
  },
  listContent: {
    paddingHorizontal: 16,
  },
  // Filter Styles
  filtersContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
    elevation: 999,
  },
  filtersDropdownContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 2000,
    elevation: 2000,
  },
  filtersInner: {
    flexDirection: 'row',
    backgroundColor: '#1c4320a8',
    padding: 8,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  filterText: {
    color: '#ffffffb1',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  },
  filterActiveText: {
    color: '#fff',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  },
  filterSlider: {
    position: 'absolute',
    top: 4,
    left: 12,
    height: 40,
    backgroundColor: '#557129',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  // Locate Button
  locateButton: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 6,
    zIndex: 998,
  },
  locateButtonNoFilters: {
    bottom: 30,
  },
  lockedListContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  lockedTitle: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  lockedSubtitle: {
    marginTop: 8,
    fontSize: 14,
    color: '#dfe6d7',
    textAlign: 'center',
    lineHeight: 20,
  },
  videoCard: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1c4320ff',
  },
  videoCardPlayer: {
    width: '100%',
    height: 200,
    backgroundColor: '#000',
  },
  videoCardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.77)',
    paddingHorizontal: 16,
  },
  videoCardTitle: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  videoCardDesc: {
    marginTop: 6,
    fontSize: 14,
    color: '#e8eedf',
    textAlign: 'center',
    lineHeight: 20,
  },
  hiddenVideo: {
    opacity: 0,
  },
});

export default MapScreen;
