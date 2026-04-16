import React, { useState, useEffect, useRef, useLayoutEffect, useMemo, useCallback } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { VideoView, useVideoPlayer } from 'expo-video';
import MapView, { Marker, Callout } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import GOOGLE_MAPS_APIKEY from '../../config/maps';
import { fetchBookingsSuccess } from '../../store/slices/bookingSlice';
import { bookingService } from '../../services/bookingService';
import { useTutorial } from '../../context/TutorialContext';
import { VIDEO_POINTS, MOCK_DATA } from '../../utils/constants';
import { syncTicketExpirations } from '../../utils/ticketActivation';
// import { getOrCreateMockTicket, isMockTicket, saveMockTicket } from '../../utils/mockTicket';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const UNLOCKED_VIDEOS_KEY = 'unlockedVideoIds';

const TicketVideoPlayer = ({
  label,
  description,
  overlayStyle,
  labelStyle,
  descriptionStyle,
  containerStyle,
  isVisible = true,
  isActive = false,
  isPlaying = false,
  onPlay,
  disabled = false,
}) => {
  const isLocked = !isVisible;

  const togglePlay = async () => {
    try {
      if (isLocked) {
        Alert.alert(
          'Video bloccato',
          'Scansiona il QR Code per sbloccarlo.'
        );
        return;
      }
      onPlay?.();
    } catch (error) {
      console.log('Ticket video error:', error);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.videoSection, containerStyle]}
      onPress={togglePlay}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={styles.videoPlayer} />
      <View style={[styles.videoOverlay, overlayStyle]}>
        {/* Spinner mostrato solo quando questo specifico video sta caricando
            (isActive = è il video selezionato, disabled = isPlaybackBlocking = sta caricando).
            Gli altri video mostrano solo l'icona disabilitata senza spinner. */}
        {isActive && disabled ? (
          <ActivityIndicator size="large" color="#6B7C4A" />
        ) : (
          <Ionicons
            name={isLocked ? 'lock-closed' : (isActive && isPlaying ? 'pause-circle' : 'play-circle')}
            size={42}
            color="#6B7C4A"
          />
        )}
        <Text style={[styles.qrText, labelStyle]}>{label}</Text>
        {isLocked ? (
          <Text style={[styles.videoCardDesc, descriptionStyle]}>
            Video bloccato, scansiona il QR Code per sbloccarlo.
          </Text>
        ) : description ? (
          <Text style={[styles.videoCardDesc, descriptionStyle]}>
            {description}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

// RIMOSSO: PreloadVideo creava un player nativo per ogni video point appena
// l'utente sbloccava anche un solo QR code. Con più scansioni, si accumulavano
// N player nativi in background causando crash per esaurimento memoria.
// Il preload ora avviene on-demand tramite replaceAsync in handlePlayVideo.
//
// const PreloadVideo = ({ source }) => {
//   const player = useVideoPlayer(source, (playerInstance) => {
//     playerInstance.muted = true;
//     playerInstance.volume = 0;
//   });
//   return (
//     <VideoView
//       player={player}
//       style={styles.preloadVideo}
//       nativeControls={false}
//       contentFit="contain"
//     />
//   );
// };

const MapScreen = ({ navigation }) => {
  const route = useRoute();
  const { type, fromTickets, selectedLocationId, autoNavigate, showVideos, unlockVideoId } = route.params || {};
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const offsetAnim = useRef(new Animated.Value(0)).current;
  const toggleAnim = useRef(new Animated.Value(0)).current;
  // Filters disabilitati: animazioni commentate
  // const filterAnim = useRef(new Animated.Value(0)).current;
  // const sliderAnim = useRef(new Animated.Value(0)).current;
  const mapRef = useRef(null);
  const toggleButtonRef = useRef(null);
  const listButtonRef = useRef(null);
  const firstCardRef = useRef(null);
  const viewToggleRef = useRef(null);

  const { registerElement } = useTutorial();
  const [videoPoints, setVideoPoints] = useState(VIDEO_POINTS);
  const [unlockedVideoIds, setUnlockedVideoIds] = useState([]);
  const { bookings } = useSelector(state => state.bookings);
  const hasActiveTicket = bookings?.some(
    booking => booking.status === 'used'
  );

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
  // const DROPDOWN_HEIGHT = 56;
  const SHOW_FILTERS = false; // Filtri disabilitati in list view (solo video)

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
  // const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [viewMode, setViewMode] = useState(fromTickets ? 'list' : 'map');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  // const [dropdownHeight, setDropdownHeight] = useState(DROPDOWN_HEIGHT);
  // const [filterButtonWidths, setFilterButtonWidths] = useState([0, 0, 0, 0]);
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
  // RIMOSSO: shouldPreloadVideos attivava il mount di N componenti PreloadVideo
  // non appena veniva sbloccato almeno un video. Ora il caricamento avviene
  // solo al momento della riproduzione (on-demand), senza player in background.
  //
  // const shouldPreloadVideos = hasActiveTicket && (
  //   unlockedVideoIds.length > 0 || videoPoints.some(point => point.isVisible)
  // );
  const playbackViewRef = useRef(null);
  const playbackPlayer = useVideoPlayer(null, (playerInstance) => {
    playerInstance.muted = false;
    playerInstance.volume = 1.0;
    playerInstance.playbackRate = 1.0;
    playerInstance.loop = false;
  });
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [isPlaybackBlocking, setIsPlaybackBlocking] = useState(false);
  const [isPlaybackPlaying, setIsPlaybackPlaying] = useState(false);
  const IOS_INTERRUPTION_MODE = Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX ?? 1;
  const ANDROID_INTERRUPTION_MODE = Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX ?? 1;

  const addUnlockedIds = useCallback((ids) => {
    if (!ids?.length) return [];
    const normalized = ids
      .map(id => Number(id))
      .filter(id => Number.isFinite(id));
    if (!normalized.length) return [];
    let merged = [];
    setUnlockedVideoIds(prev => {
      const next = new Set([...prev, ...normalized]);
      merged = Array.from(next);
      return merged;
    });
    return normalized;
  }, []);

  const applyUnlockedIds = useCallback((ids) => {
    if (!ids?.length) return;
    const normalized = addUnlockedIds(ids);
    if (!normalized.length) return;
    setVideoPoints(prev =>
      prev.map(item =>
        normalized.includes(item.id) ? { ...item, isVisible: true } : item
      )
    );
  }, [addUnlockedIds]);

  const persistUnlockedId = useCallback(async (videoId) => {
    try {
      const raw = await AsyncStorage.getItem(UNLOCKED_VIDEOS_KEY);
      const current = raw ? JSON.parse(raw) : [];
      const normalized = Array.isArray(current) ? current : [];
      if (!normalized.includes(videoId)) {
        normalized.push(videoId);
        await AsyncStorage.setItem(UNLOCKED_VIDEOS_KEY, JSON.stringify(normalized));
      }
    } catch (error) {
      console.log('Persist unlock error:', error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(UNLOCKED_VIDEOS_KEY)
      .then(raw => {
        if (!raw || !isMounted) return;
        const ids = JSON.parse(raw);
        applyUnlockedIds(ids);
      })
      .catch(error => {
        console.log('Load unlocked videos error:', error);
      });
    return () => {
      isMounted = false;
    };
  }, [applyUnlockedIds]);

  useEffect(() => {
    if (hasActiveTicket) return;
    setUnlockedVideoIds([]);
    setVideoPoints(prev => prev.map(item => ({ ...item, isVisible: false })));
    AsyncStorage.removeItem(UNLOCKED_VIDEOS_KEY).catch(error => {
      console.log('Clear unlocks error:', error);
    });
  }, [bookings, hasActiveTicket]);

  useEffect(() => {
    let isMounted = true;
    const syncExpirations = async () => {
      if (!bookings?.length) return;
      const { updatedBookings, expiredBookingIds, didExpire } = await syncTicketExpirations(bookings);
      if (!isMounted) return;
      if (expiredBookingIds.length > 0) {
        // const mockTicket = await getOrCreateMockTicket();
        await Promise.all(
          expiredBookingIds.map(bookingId =>
            // isMockTicket({ id: bookingId })
            //   ? saveMockTicket({ ...mockTicket, status: 'cancelled' })
            //   :
            bookingService.updateBookingStatus(bookingId, 'cancelled')
                .catch(error => console.log('Expire ticket error:', error))
          )
        );
      }
      if (didExpire) {
        dispatch(fetchBookingsSuccess(updatedBookings));
      }
    };
    syncExpirations();
    return () => {
      isMounted = false;
    };
  }, [bookings, dispatch]);

  useEffect(() => {
    if (unlockVideoId === undefined || unlockVideoId === null) return;
    const normalizedId = Number(unlockVideoId);
    if (!Number.isFinite(normalizedId)) return;
    setVideoPoints(prev =>
      prev.map(item =>
        item.id === normalizedId ? { ...item, isVisible: true } : item
      )
    );
    addUnlockedIds([normalizedId]);
    persistUnlockedId(normalizedId);
    setShowVideoPoints(true);
  }, [unlockVideoId, addUnlockedIds, persistUnlockedId]);

  useEffect(() => {
    const statusSub = playbackPlayer.addListener('statusChange', ({ status, error }) => {
      if (status === 'error') {
        console.log('Ticket video error:', error);
        setIsPlaybackBlocking(false);
        setIsPlaybackPlaying(false);
        setActiveVideoId(null);
        Alert.alert('Errore', 'Non è stato possibile riprodurre il video.');
        return;
      }
      if (status === 'readyToPlay') {
        // Il video è pronto: nascondi lo spinner e apri il fullscreen.
        // Spostato qui da handlePlayVideo per evitare di entrare in fullscreen
        // prima che il video sia effettivamente caricato (causava schermo nero).
        setIsPlaybackBlocking(false);
        playbackViewRef.current?.enterFullscreen();
      }
    });
    const playingSub = playbackPlayer.addListener('playingChange', ({ isPlaying }) => {
      setIsPlaybackPlaying(isPlaying);
    });
    const endSub = playbackPlayer.addListener('playToEnd', () => {
      playbackPlayer.pause();
      playbackPlayer.currentTime = 0;
      setIsPlaybackPlaying(false);
      setActiveVideoId(null);
    });
    return () => {
      statusSub.remove();
      playingSub.remove();
      endSub.remove();
    };
  }, [playbackPlayer]);

  const handlePlayVideo = useCallback(async (item) => {
    try {
      if (!item?.video) return;
      setIsPlaybackBlocking(true);
      setActiveVideoId(item.id);
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
        interruptionModeIOS: IOS_INTERRUPTION_MODE,
        interruptionModeAndroid: ANDROID_INTERRUPTION_MODE,
      });
      playbackPlayer.pause();
      playbackPlayer.currentTime = 0;
      await playbackPlayer.replaceAsync(item.video);
      playbackPlayer.play();
      // RIMOSSO: enterFullscreen era chiamato subito dopo play(), prima che il video
      // fosse pronto, causando potenziale schermo nero. Ora viene chiamato nel
      // listener 'readyToPlay' sopra, quando il player segnala che è pronto.
      // await playbackViewRef.current?.enterFullscreen();
    } catch (error) {
      console.log('Ticket video error:', error);
      setIsPlaybackBlocking(false);
      setIsPlaybackPlaying(false);
      setActiveVideoId(null);
    }
  }, [IOS_INTERRUPTION_MODE, ANDROID_INTERRUPTION_MODE, playbackPlayer]);

  const handlePlaybackFullscreenExit = useCallback(() => {
    try {
      playbackPlayer.pause();
      playbackPlayer.currentTime = 0;
      setIsPlaybackPlaying(false);
      setActiveVideoId(null);
    } catch (error) {
      console.log('Ticket video stop error:', error);
    } finally {
      setIsPlaybackBlocking(false);
    }
  }, [playbackPlayer]);

  // // Initialize filter animation (disabilitato)
  // useEffect(() => {
  //   Animated.timing(filterAnim, {
  //     toValue: 0,
  //     duration: 0,
  //     useNativeDriver: false,
  //   }).start();
  // }, []);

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

  // // Toggle filters animation (disabilitato)
  // const toggleFilters = () => {
  //   const toValue = filtersExpanded ? 0 : (dropdownHeight + 10);
  //   Animated.timing(offsetAnim, {
  //     toValue,
  //     duration: 180,
  //     useNativeDriver: true,
  //     easing: Easing.bezier(0, 0, 0, 0.88)
  //   }).start();
  //   setFiltersExpanded(prev => !prev);
  // };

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
      <VideoView
        ref={playbackViewRef}
        player={playbackPlayer}
        style={styles.playbackVideo}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: false }}
        onFullscreenExit={handlePlaybackFullscreenExit}
      />
      {/* RIMOSSO: blocco di preload che montava un VideoView/player nativo per ogni
          video point. Ora non esiste più nessun player "silenzioso" in background:
          il caricamento parte solo quando l'utente preme play (on-demand). */}
      {/* {shouldPreloadVideos && (
        <View pointerEvents="none">
          {videoPoints.map(item => (
            <PreloadVideo key={`preload-${item.id}`} source={item.video} />
          ))}
        </View>
      )} */}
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
            provider={
              Platform.OS === 'android' && GOOGLE_MAPS_APIKEY
                ? MapView.PROVIDER_GOOGLE
                : MapView.PROVIDER_DEFAULT
            }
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
              {hasActiveTicket && (
                <TouchableOpacity
                  style={[styles.qrFloatingButton, styles.qrFloatingButtonList]}
                  onPress={() => navigation.navigate('qrReader')}
                >
                  <Ionicons name="qr-code" size={24} color="#fff" />
                </TouchableOpacity>
              )}
              {hasActiveTicket ? (
                <FlatList
                  data={videoPoints}
                  keyExtractor={item => item.id.toString()}
                  renderItem={({ item }) => (
                    <TicketVideoPlayer
                      label={item.title}
                      description={item.description}
                      isVisible={item.isVisible || unlockedVideoIds.includes(item.id)}
                      isActive={activeVideoId === item.id}
                      isPlaying={isPlaybackPlaying}
                      onPlay={() => handlePlayVideo(item)}
                      disabled={isPlaybackBlocking}
                      containerStyle={styles.videoCard}
                      overlayStyle={styles.videoCardOverlay}
                      labelStyle={styles.videoCardTitle}
                      descriptionStyle={styles.videoCardDesc}
                    />
                  )}
                  contentContainerStyle={[styles.listContent, {
                    paddingTop: (insets.top || 0) + 12 + TOGGLE_HEIGHT + 16,
                    paddingBottom: 20
                  }]}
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
      <Modal visible={isPlaybackBlocking} transparent animationType="fade">
        <View style={styles.blockingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.blockingText}>Caricamento video...</Text>
        </View>
      </Modal>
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
    backgroundColor: '#354d38',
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
  qrFloatingButton: {
    position: 'absolute',
    right: 20,
    backgroundColor: '#557129',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 5,
    elevation: 8,
    zIndex: 998,
  },
  qrFloatingButtonList: {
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
  videoSection: {
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#f8f9faa2',
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoPlayer: {
    width: '100%',
    height: 200,
    backgroundColor: '#000',
    borderRadius: 12,
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  qrText: {
    marginTop: 8,
    fontSize: 12,
    color: '#1C4320',
    fontWeight: '600',
    textAlign: 'center',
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
  blockingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockingText: {
    marginTop: 12,
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  preloadVideo: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  playbackVideo: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});

export default MapScreen;
