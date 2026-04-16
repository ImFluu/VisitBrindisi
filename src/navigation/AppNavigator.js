import React, { useRef, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { lightTheme } from '../styles/theme';
import * as Linking from 'expo-linking';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

// Main Screens
import HomeScreen from '../screens/main/HomeScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import BookingsScreen from '../screens/main/BookingsScreen';
import PaymentsScreen from '../screens/main/PaymentsScreen';
import AddPaymentMethodScreen from '../screens/main/AddPaymentMethodScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import AccountInfoScreen from '../screens/main/AccountInfoScreen';
import EditProfileScreen from '../screens/main/EditProfileScreen';
import ChangePasswordScreen from '../screens/main/ChangePasswordScreen';
import PrivacyScreen from '../screens/main/PrivacyScreen';
import TermScreen from '../screens/main/TermScreen';

// Feature Screens
import AttractionsScreen from '../screens/explore/AttractionsScreen';
import RestaurantsScreen from '../screens/explore/RestaurantsScreen';
import BNBScreen from '../screens/explore/BNBScreen';
import MapScreen from '../screens/explore/MapScreen';
import DetailsScreen from '../screens/explore/DetailsScreen';
import MenuScreen from '../screens/explore/MenuScreen';
import QRReaderScreen from '../screens/explore/QRReaderScreen';
import TicketsScreen from '../screens/tickets/TicketsScreen';
import PurchaseScreen from '../screens/tickets/PurchaseScreen';
import PaymentReturnScreen from '../screens/tickets/PaymentReturnScreen';
import { useTranslation } from 'react-i18next';
import TutorialOverlay from '../components/ui/TutorialOverlay';
import { useTutorial } from '../context/TutorialContext';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const linking = {
  prefixes: ['visitbrindisi://'],
  config: {
    screens: {
      PaymentReturn: 'payment-return',
      MainTabs: {
        screens: {
          Attrazioni: {
            path: 'MapScreen',
            parse: {
              unlockVideoId: Number,
              showVideos: (value) => value === 'true'
            }
          }
        }
      }
    }
  }
};

const LoadingScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
    <ActivityIndicator size="large" color="#557129" />
  </View>
);

function MainTabNavigator() {
  const { t } = useTranslation();
  const { tutorialCompleted } = useSelector(state => state.auth);
  const { registerElement } = useTutorial();

  const homeTabRef = useRef(null);
  const attractionsTabRef = useRef(null);
  const bookingsTabRef = useRef(null);
  const profileTabRef = useRef(null);

  useEffect(() => {
    if (homeTabRef.current) {
      registerElement('homeTab', homeTabRef);
    }
    if (attractionsTabRef.current) {
      registerElement('attractionsTab', attractionsTabRef);
    }
    if (bookingsTabRef.current) {
      registerElement('bookingsTab', bookingsTabRef);
    }
    if (profileTabRef.current) {
      registerElement('profileTab', profileTabRef);
    }
  }, [registerElement]);

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === 'Home') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Attrazioni') {
              iconName = focused ? 'map' : 'map-outline';
            } else if (route.name === 'Prenotazioni') {
              iconName = focused ? 'calendar' : 'calendar-outline';
            } else if (route.name === 'Profilo') {
              iconName = focused ? 'person' : 'person-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#557129',
          tabBarInactiveTintColor: '#425622',
          tabBarStyle: {
            backgroundColor: lightTheme.colors.light,
            borderTopWidth: 0,
          },
          headerShown: false,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Home', tabBarButton: (props) => <TouchableOpacity {...props} ref={homeTabRef} /> }} />
        <Tab.Screen name="Attrazioni" component={MapScreen} options={{ title: t('explore'), tabBarButton: (props) => <TouchableOpacity {...props} ref={attractionsTabRef} /> }} initialParams={{ viewMode: 'map' }} />
        <Tab.Screen name="Prenotazioni" component={TicketsScreen} options={{ title: t('tickets'), tabBarButton: (props) => <TouchableOpacity {...props} ref={bookingsTabRef} /> }} />
        <Tab.Screen name="Profilo" component={ProfileScreen} options={{ title: t('profile'), tabBarButton: (props) => <TouchableOpacity {...props} ref={profileTabRef} /> }} />
      </Tab.Navigator>
      {!tutorialCompleted && <TutorialOverlay />}
    </View>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, initializing } = useSelector(state => state.auth);
  const { t } = useTranslation();

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {initializing ? (
          <Stack.Screen name="Loading" component={LoadingScreen} />
        ) : !isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabNavigator} />
            <Stack.Screen name="Map" component={MapScreen} options={{ headerShown: true, title: t('map') }} />
            <Stack.Screen name="Details" component={DetailsScreen} options={{ headerShown: true, title: t('details') }} />
            <Stack.Screen name="Menu" component={MenuScreen} options={{ headerShown: true, title: t('menu') }} />
            <Stack.Screen name="Tickets" component={TicketsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Bookings" component={BookingsScreen} options={{ headerShown: true, title: t('myBookings') }} />
            <Stack.Screen name="Purchase" component={PurchaseScreen} options={{ headerShown: false, title: t('purchase') }} />
            <Stack.Screen name="PaymentReturn" component={PaymentReturnScreen} options={{ headerShown: false }} />
            <Stack.Screen name="qrReader" component={QRReaderScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Payments" component={PaymentsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AddPaymentMethod" component={AddPaymentMethodScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AccountInfo" component={AccountInfoScreen} options={{ headerShown: false }} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ headerShown: false }} />
            <Stack.Screen name="BNB" component={BNBScreen} options={{ headerShown: true, title: t('bnb') }} />
            <Stack.Screen name="Restaurants" component={RestaurantsScreen} options={{ headerShown: true, title: t('restaurants') }} />
            <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ headerShown: true, title: t('privacy') }} />
            <Stack.Screen name="Terms" component={TermScreen} options={{ headerShown: true, title: t('terms') }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
