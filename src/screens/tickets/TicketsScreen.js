import React, { useState, useEffect, useRef, useCallback } from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert, Animated, Easing, Platform} from 'react-native';
// import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useFocusEffect } from '@react-navigation/native';
import {
  fetchBookingsStart,
  fetchBookingsSuccess,
  fetchBookingsFailure
} from '../../store/slices/bookingSlice';
import { bookingService } from '../../services/bookingService';
import { recordTicketActivation, syncTicketExpirations } from '../../utils/ticketActivation';
// import { createNewMockTicket, getOrCreateMockTicket, isMockTicket, saveMockTicket } from '../../utils/mockTicket';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import AttractionsScreen from '../explore/AttractionsScreen';
import MapScreen from '../explore/MapScreen';
import { useTutorial } from '../../context/TutorialContext';
import { lightTheme } from '../../styles/theme';

const TicketVideoPlayer = ({ source, label }) => {
  const videoViewRef = useRef(null);
  const player = useVideoPlayer(source, (playerInstance) => {
    playerInstance.muted = false;
    playerInstance.volume = 1.0;
    playerInstance.playbackRate = 1.0;
    playerInstance.loop = false;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const IOS_INTERRUPTION_MODE = Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX ?? 1;
  const ANDROID_INTERRUPTION_MODE = Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX ?? 1;

  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
      interruptionModeIOS: IOS_INTERRUPTION_MODE,
      interruptionModeAndroid: ANDROID_INTERRUPTION_MODE,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const statusSub = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'error') {
        console.log('Ticket video error:', error);
        Alert.alert('Errore', 'Non è stato possibile riprodurre il video.');
      }
    });
    const playingSub = player.addListener('playingChange', ({ isPlaying: playing }) => {
      setIsPlaying(playing);
    });
    const endSub = player.addListener('playToEnd', () => {
      player.pause();
      player.currentTime = 0;
      setIsPlaying(false);
    });
    return () => {
      statusSub.remove();
      playingSub.remove();
      endSub.remove();
    };
  }, [player]);

  const togglePlay = async () => {
    try {
      if (!videoViewRef.current) return;
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
        interruptionModeIOS: IOS_INTERRUPTION_MODE,
        interruptionModeAndroid: ANDROID_INTERRUPTION_MODE,
      });
      player.muted = false;
      player.volume = 1.0;
      player.playbackRate = 1.0;
      player.currentTime = 0;
      player.play();
      await videoViewRef.current?.enterFullscreen();
    } catch (error) {
      console.log('Ticket video error:', error);
      Alert.alert('Errore', 'Impossibile avviare il video del ticket.');
    }
  };

  const handleFullscreenExit = () => {
    try {
      player.pause();
      player.currentTime = 0;
      setIsPlaying(false);
    } catch (error) {
      console.log('Ticket video stop error:', error);
    }
  };

  return (
    <TouchableOpacity style={styles.videoSection} onPress={togglePlay}>
      <VideoView
        ref={videoViewRef}
        player={player}
        style={styles.videoPlayer}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: false }}
        onFullscreenExit={handleFullscreenExit}
      />
      <View style={styles.videoOverlay}>
        <Ionicons
          name={isPlaying ? 'pause-circle' : 'play-circle'}
          size={42}
          color="#6B7C4A"
        />
        <Text style={styles.qrText}>{label}</Text>
      </View>
    </TouchableOpacity>
  );
};


const TicketsScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const dispatch = useDispatch();
  const { bookings } = useSelector(state => state.bookings);
  const user = useSelector(state => state.auth.user);
  const filterAnim = useRef(new Animated.Value(0)).current;
  const FILTER_GAP = 12;
  const fallbackLayouts = [
    { width: 78, x: 0 },
    { width: 78, x: 78 + FILTER_GAP },
    { width: 92, x: 78 + FILTER_GAP + 78 + FILTER_GAP },
    {
      width: 100,
      x: 78 + FILTER_GAP + 78 + FILTER_GAP + 92 + FILTER_GAP
    },
  ];
  const [filterLayouts, setFilterLayouts] = useState(fallbackLayouts);

  const { t } = useTranslation();
  const { registerElement } = useTutorial();
  const ticketsTabRef = useRef(null);
  // const mockUpdateInProgress = useRef(false);

  useEffect(() => {
    registerElement('ticketsTab', ticketsTabRef);
  }, []);


  const loadBookings = useCallback(async () => {
    setRefreshing(true);
    dispatch(fetchBookingsStart());

    try {
      // const mockTicket = await getOrCreateMockTicket();
      const result = await bookingService.getBookings(user);
      const bookingsList = Array.isArray(result) ? result : (result?.bookings || []);
      // const mergedBookings = [mockTicket, ...bookingsList];
      const { updatedBookings, expiredBookingIds } = await syncTicketExpirations(bookingsList);

      if (expiredBookingIds.length > 0) {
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

      dispatch(fetchBookingsSuccess(updatedBookings));
    } catch (error) {
      // try {
      //   const mockTicket = await getOrCreateMockTicket();
      //   dispatch(fetchBookingsSuccess([mockTicket]));
      // } catch (mockError) {
      //   dispatch(fetchBookingsFailure(error.message));
      // }
      dispatch(fetchBookingsFailure(error.message));
      // Alert.alert('Nessun ticket disponibile', 'Non hai ancora acquistato nessun ticket.');
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings])
  );

  const getFilterIndex = (type) => {
    if (type === 'all') return 0;
    if (type === 'confirmed') return 1;
    if (type === 'used') return 2;
    if (type === 'cancelled') return 3;
    return 0;
  };

  const filteredBookings = bookings.filter(booking => {
    if (!booking) return false;
    // if (isMockTicket(booking) && booking.status === 'cancelled') return false;
    if (filterType === 'all') return true;
    return booking.status === filterType;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return '#4CAF50';
      case 'used':
        return '#e5be01';
      case 'cancelled':
        return '#FF3B30';
      default:
        return '#666';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'confirmed':
        return t('active');
      case 'used':
        return t('used');
      case 'cancelled':
        return t('terminated');
      case 'expired':
        return t('expired');
      default:
        return status;
    }
  };

  const getFilterLabel = (type) => {
    switch (type) {
      case 'all':
        return t('all');
      case 'confirmed':
        return t('active');
      case 'used':
        return t('used');
      case 'cancelled':
        return t('terminatedPlural');
      default:
        return type;
    }
  };

  const handleUseTicket = async (booking) => {
    Alert.alert(
      t('useTicket'),
      t('confirmUseTicket', { name: booking.serviceName }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: 'Utilizza',
          onPress: async () => {
            try {
              // if (isMockTicket(booking)) {
              //   await saveMockTicket({ ...booking, status: 'used' });
              //   dispatch(fetchBookingsSuccess(
              //     bookings.map(item => item?.id === booking.id ? { ...booking, status: 'used' } : item)
              //   ));
              // } else {
                await bookingService.updateBookingStatus(booking.id, 'used');
              // }
              await recordTicketActivation(booking.id);
              Alert.alert(t('success'), t('ticketActivated'));
              loadBookings();

              // Dopo l'uso mostra la list view con i punti video
              setTimeout(() => {
                navigation.navigate('Attrazioni', {
                  fromTickets: true,
                  viewMode: 'list',
                  showVideos: true
                });
              },1500);
            } catch (error) {
              Alert.alert(t('error'), t('ticketUseError'));
              console.error('Error using ticket:', error);
            }
          }
        },
      ]
    );
  };

  // useEffect(() => {
  //   if (!bookings?.length || mockUpdateInProgress.current) return;
  //   const ensureMockTicket = async () => {
  //     mockUpdateInProgress.current = true;
  //     try {
  //       const mockTicket = await getOrCreateMockTicket();
  //       const existing = bookings.some(item => isMockTicket(item));
  //       if (!existing) {
  //         dispatch(fetchBookingsSuccess([mockTicket, ...bookings]));
  //       }
  //     } catch (error) {
  //       console.log('Mock ticket init error:', error);
  //     } finally {
  //       mockUpdateInProgress.current = false;
  //     }
  //   };
  //   ensureMockTicket();
  // }, [bookings, dispatch]);

  const handleViewDetails = (booking) => {
    navigation.navigate('Details', {
      item: {
        id: booking.serviceId,
        name: booking.serviceName,
        type: booking.serviceType
      }
    });
  };

  // const handleResetMockTicket = async () => {
  //   Alert.alert(
  //     'Reset ticket mock',
  //     'Vuoi davvero resettare il ticket mock?',
  //     [
  //       { text: t('cancel'), style: 'cancel' },
  //       {
  //         text: 'Reset',
  //         style: 'destructive',
  //         onPress: async () => {
  //           try {
  //             const mockTicket = await getOrCreateMockTicket();
  //             const nextMockTicket = await createNewMockTicket();
  //             await AsyncStorage.removeItem('@ticketActivationTimes');
  //             await AsyncStorage.removeItem('unlockedVideoIds');
  //             dispatch(fetchBookingsSuccess(
  //               bookings
  //                 .filter(item => !(item && isMockTicket(item)))
  //                 .concat({ ...mockTicket, status: 'cancelled' }, nextMockTicket)
  //             ));
  //             loadBookings();
  //           } catch (error) {
  //             console.log('Mock ticket reset error:', error);
  //           }
  //         },
  //       },
  //     ]
  //   );
  // };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const sliderWidths = filterLayouts.map((layout, index) => layout?.width || fallbackLayouts[index].width);
  const sliderPositions = filterLayouts.map((layout, index) => layout?.x || fallbackLayouts[index].x);

  return (
    <View style={styles.container}>
      {/* Filter Tabs */}
      <View style={styles.filtersContainer} pointerEvents="box-none" ref={ticketsTabRef}>
        <View style={styles.filtersInner}>
          <Animated.View
            style={[
              styles.filterSlider,
              {
                width: filterAnim.interpolate({
                  inputRange: [0, 1, 2, 3],
                  outputRange: sliderWidths
                }),
                transform: [{
                  translateX: filterAnim.interpolate({
                    inputRange: [0, 1, 2, 3],
                    outputRange: sliderPositions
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
              const x = e.nativeEvent.layout.x;
              setFilterLayouts(prev => {
                const next = [...prev];
                next[0] = { width: w, x };
                return next;
              });
            }}
          >
            <Text style={filterType === 'all' ? styles.filterActiveText : styles.filterText}>
              {getFilterLabel('all')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => {
              const index = getFilterIndex('confirmed');
              Animated.timing(filterAnim, {
                toValue: index,
                duration: 220,
                useNativeDriver: false,
                easing: Easing.bezier(0, 0, 0, 0.88)
              }).start();
              setFilterType('confirmed');
            }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              const x = e.nativeEvent.layout.x;
              setFilterLayouts(prev => {
                const next = [...prev];
                next[1] = { width: w, x };
                return next;
              });
            }}
          >
            <Text style={filterType === 'confirmed' ? styles.filterActiveText : styles.filterText}>
              {getFilterLabel('confirmed')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => {
              const index = getFilterIndex('used');
              Animated.timing(filterAnim, {
                toValue: index,
                duration: 220,
                useNativeDriver: false,
                easing: Easing.bezier(0, 0, 0, 0.88)
              }).start();
              setFilterType('used');
            }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              const x = e.nativeEvent.layout.x;
              setFilterLayouts(prev => {
                const next = [...prev];
                next[2] = { width: w, x };
                return next;
              });
            }}
          >
            <Text style={filterType === 'used' ? styles.filterActiveText : styles.filterText}>
              {getFilterLabel('used')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => {
              const index = getFilterIndex('cancelled');
              Animated.timing(filterAnim, {
                toValue: index,
                duration: 220,
                useNativeDriver: false,
                easing: Easing.bezier(0, 0, 0, 0.88)
              }).start();
              setFilterType('cancelled');
            }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              const x = e.nativeEvent.layout.x;
              setFilterLayouts(prev => {
                const next = [...prev];
                next[3] = { width: w, x };
                return next;
              });
            }}
          >
            <Text style={filterType === 'cancelled' ? styles.filterActiveText : styles.filterText}>
              {getFilterLabel('cancelled')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      {/* Tickets List */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadBookings} />
        }
        contentContainerStyle={styles.contentContainer}
      >
        {filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="ticket" size={64} color="#1c4320a8" />
            <Text style={styles.emptyStateTitle}>{t('noTickets')}</Text>
            <Text style={styles.emptyStateText}>
              {filterType === 'all'
                ? t('noTicketsYet')
                : t('noTicketsStatus', { status: getFilterLabel(filterType).toLowerCase() })
              }
            </Text>
          </View>
        ) : (
          filteredBookings.map(booking => booking && (
            <TouchableOpacity
              key={booking.id}
              style={styles.ticketCard}
              activeOpacity={0.9}
              // disabled={!isMockTicket(booking)}
              // onLongPress={() => {
              //   if (isMockTicket(booking)) {
              //     handleResetMockTicket();
              //   }
              // }}
            >
              {/* Ticket Header */}
              <View style={styles.ticketHeader}>
                <View style={styles.serviceInfo}>
                  <Text style={styles.serviceName}>{booking.serviceName}</Text>
                  <Text style={styles.bookingDate}>
                    {formatDate(booking.date)} • {booking.time}
                  </Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(booking.status) }
                ]}>
                  <Text style={styles.statusText}>
                    {getStatusText(booking.status)}
                  </Text>
                </View>
              </View>

              {/* Ticket Details */}
              <View style={styles.ticketDetails}>
                <View style={styles.detailItem}>
                  <Ionicons name="calendar" size={16} color="#fff" />
                  <Text style={styles.detailText}>
                    {formatDate(booking.date)}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="time" size={16} color="#fff" />
                  <Text style={styles.detailText}>{booking.time}</Text>
                </View>
              </View>
              {/* Ticket Actions */}
              <View style={styles.ticketActions}>
                {booking.status === 'confirmed' && (
                  <TouchableOpacity
                    style={styles.useButton}
                    onPress={() => handleUseTicket(booking)}
                  >
                    <Text style={styles.useButtonText}>{t('useTicketButton')}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.detailsButton}
                  onPress={() => handleViewDetails(booking)}
                >
                  <Text style={styles.detailsButtonText}>{t('details')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1c432067',

  },
  filtersContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 999,
    elevation: 999,
  },
  filtersInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#557129ad',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 26,
    minHeight: 52,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    marginHorizontal: 6,
  },
  filterText: {
    color: '#fff',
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
    top: 6,
    left: 0,
    height: 40,
    backgroundColor: lightTheme.colors.primary,
    borderRadius: 20,
    // shadowColor: '#000',
    // shadowOpacity: 0.15,
    // shadowOffset: { width: 0, height: 2 },
    // shadowRadius: 4,
    // elevation: 6,
  },
  scrollView: {
    flex: 1,
    marginTop: "15%",
  },
  contentContainer: {
    padding: 15,
    paddingBottom: 80,
  },
  ticketCard: {
    backgroundColor: '#1c432077',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    position: 'relative',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },

  serviceInfo: {
    flex: 1,
    marginRight: 10,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  bookingDate: {
    fontSize: 14,
    color: '#fff',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  ticketDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#fff',
    marginLeft: 6,
  },
  videoSection: {
    alignItems: 'center',
    marginBottom: 15,
    padding: 12,
    backgroundColor: '#f8f9faa2',
    borderRadius: 8,
    overflow: 'hidden',
  },
  videoPlayer: {
    width: '100%',
    height: 200,
    backgroundColor: '#000',
    borderRadius: 8,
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
  ticketActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  useButton: {
    flex: 1,
    backgroundColor: '#557129',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
  },
  useButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  detailsButton: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e280eff',

  },
  detailsButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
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
    color: lightTheme.colors.primaryDark,
    marginTop: 20,
    marginBottom: 10,
  },
  emptyStateText: {
    fontSize: 14,
    color:  lightTheme.colors.primaryDark,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  exploreButton: {
    marginTop: 10,
    borderRadius: 24,
  },
});

export default TicketsScreen;
