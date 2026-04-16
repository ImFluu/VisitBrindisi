import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { logout } from '../../store/slices/authSlice';
import { lightTheme } from '../../styles/theme';
import { firebaseAuthService } from '../../services/firebaseAuthService';


const ProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { t } = useTranslation();

  // Usa i campi name/surname; fallback alla parte prima di @ solo se non esistono
  const fullName =
    [user?.name, user?.surname].filter(Boolean).join(' ').trim() ||
    (user?.email ? user.email.split('@')[0] : '');

  const initials = [user?.name, user?.surname]
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    Alert.alert(
      t('logout'),
      t('confirmLogout'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('logout'),
          style: 'destructive',
          onPress: async () => {
            try {
              await firebaseAuthService.logout();
              dispatch(logout());
            } catch (error) {
              Alert.alert('Errore', error?.message || 'Logout fallito');
            }
          }
        },
      ]
    );
  };

  const menuItems = [
    // {
    //   id: 1,
    //   title: t('myBookings'),
    //   icon: 'calendar',
    //   screen: 'Bookings',
    // },
    {
      id: 2,
      title: t('myTickets'),
      icon: 'ticket',
      screen: 'MainTabs',
      params: { screen: 'Prenotazioni' },
    },
    {
      id: 3,
      title: t('myPayments'),
      icon: 'card',
      screen: 'Payments',
    },
    {
      id: 4,
      title: t('settings'),
      icon: 'settings',
      screen: 'Settings',
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {initials || (user?.email ? user.email[0].toUpperCase() : '')}
            </Text>
          </View>
          <Text style={styles.userName}>
            {fullName || t('notAvailable')}
          </Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          {menuItems.map(item => (
            <TouchableOpacity
              key={item.id}
              style={styles.menuItem}
              onPress={() => navigation.navigate(item.screen, item.params)}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name={item.icon} size={22} color="#1c4320a8" />
                <Text style={styles.menuItemText}>{item.title}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ccc" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Logout Button */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={22} color="#1c4320a8" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: lightTheme.colors.white,
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    paddingTop: "20%",
    backgroundColor: '#1c4320a8',
    alignItems: 'center',
    padding: 30,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#21a33b',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 16,
    color: '#fff',
  },
  menuSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    margin: 20,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  footer: {
    paddingTop: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    margin: 20,
    padding: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1c4320a8',
    // width: '70%',
  },
  logoutText: {
    color: '#1c4320a8',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
});

export default ProfileScreen;
