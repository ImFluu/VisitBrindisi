import React, { useState, useEffect } from 'react';
import {
  Animated,
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
  ImageBackground,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { fetchAttractionsSuccess } from '../../store/slices/attractionSlice';
import { mockAttractionService } from '../../services/attractionService';
import Card from '../../components/ui/Card';
import { useTutorial } from '../../context/TutorialContext';
import { lightTheme } from '../../styles/theme';

const HEADER_HEIGHT = 300;

const HomeScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [featuredItems, setFeaturedItems] = useState([]);
  const dispatch = useDispatch();
  const { attractions } = useSelector(state => state.attractions);
  const { t } = useTranslation();
  const { registerElement } = useTutorial();

  const loadData = async () => {
    setRefreshing(true);
    try {
      const attractionsResult = await mockAttractionService.getAttractions('Brindisi di Montagna');
      dispatch(fetchAttractionsSuccess(attractionsResult.attractions));
      setFeaturedItems(attractionsResult.attractions.slice(0, 3));
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    navigation?.setOptions({ headerShown: false });
  }, [navigation]);

  const onRefresh = () => loadData();
  const scrollY = useState(new Animated.Value(0))[0];

  const categories = [
    { id: 1, name: t('attractions'), icon: '🏛️', screen: 'Attrazioni', color: '#F3F1E9' },
    { id: 2, name: t('myTickets'), icon: '🎫', screen: 'Prenotazioni', color: '#F3F1E9' },
  ];

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require('../../../assets/images/castello.jpeg')}
        style={styles.welcomeSection}
        imageStyle={{ opacity: 0.91,
          resizeMode: 'cover',
          shadowColor: lightTheme.colors.black,
          shadowOffset: { width: 10, height: 1.5 },
          shadowOpacity: 1,
          shadowRadius: 0,
          elevation: -5,
        }}
      >
        <LinearGradient
          colors={['rgba(0,0,0,0.65)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.4}}
          style={styles.gradientOverlay}
        />
        <Image
          source={require('../../../assets/images/logo_visit.png')}
          style={styles.logo}
        />
      </ImageBackground>


      {/* --- CONTENUTO SCORREVOLE --- */}
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: HEADER_HEIGHT, paddingBottom: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        decelerationRate={1}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
      >

        {/* Categories Grid */}
        <View style={styles.firstSection}>
          <Text style={styles.sectionTitle}>{t('categories')}</Text>
          <View style={styles.categoriesGrid}>
            {categories.map(category => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryCard}
                onPress={() => navigation.navigate(category.screen)}
              >
                <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
                  <Text style={styles.categoryIconText}>{category.icon}</Text>
                </View>
                <Text style={styles.categoryName}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Featured Attractions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('attEvidence')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Attrazioni')}>
              <Text style={styles.seeAllText}>{t('seeAll')}</Text>
            </TouchableOpacity>
          </View>

          {featuredItems.map(item => (
            <Card
              key={item.id}
              title={item.name}
              subtitle={item.location}
              description={item.description}
              price={item.price}
              onPress={() =>
                navigation.navigate('Details', { item: { ...item, type: 'attraction' } })
              }
              actionText={t('buy')}
            />
          ))}

        </View>
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: lightTheme.colors.white,
  },
  welcomeSection: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    overflow: 'hidden',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  logo: {
    width: '40%',
    height: '20%',
    resizeMode: 'contain',
    position: 'absolute',
    top: 50,
    alignContent: 'center',
    zIndex: 10000,

  },
  scrollView: {
    position: 'relative',
    zIndex: 2,
    backgroundColor: 'transparent',
  },
  firstSection: {
    padding: 20,
    backgroundColor: lightTheme.colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  section: {
    padding: 20,
    backgroundColor: lightTheme.colors.white,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: lightTheme.colors.primary,
  },
  seeAllText: {
    color: lightTheme.colors.primary,
    fontWeight: '600',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  categoryCard: {
    width: '48%',
    alignItems: 'center',
    padding: 15,
    backgroundColor: lightTheme.colors.white,
    borderRadius: 12,
    marginBottom: 10,
    elevation: 2,
  },
  categoryIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryIconText: {
    fontSize: 24,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    color: lightTheme.colors.primary,
  },
});

export default HomeScreen;
