import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
// import { logout } from '../../store/slices/authSlice';

const AccountInfoScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { t } = useTranslation();

//   const handleLogout = () => {
//     dispatch(logout());
//     navigation.navigate('Login');
//   };

  return (
    <ScrollView style={styles.container}>
      {/* Back Arrow */}
      <View style={styles.backArrowContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backArrow}>
          <Ionicons name="arrow-back" size={24} color="#1C4320" />
        </TouchableOpacity>
      </View>

      {/* Account Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('accountInfo')}</Text>
        <View style={styles.sectionContent}>
          <View style={styles.infoItem}>
            <Ionicons name="person" size={22} color="#2E714A" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t('name')}</Text>
              <Text style={styles.infoValue}>{user?.name || t('notAvailable')}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoItem}>
            <Ionicons name="person" size={22} color="#2E714A" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t('surname')}</Text>
              <Text style={styles.infoValue}>{user?.surname || t('notAvailable')}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoItem}>
            <Ionicons name="mail" size={22} color="#2E714A" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t('email')}</Text>
              <Text style={styles.infoValue}>{user?.email || t('notAvailable')}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.infoItem}>
            <Ionicons name="calendar" size={22} color="#2E714A" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t('memberSince')}</Text>
              <Text style={styles.infoValue}>
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('it-IT') : t('notAvailable')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('actions')}</Text>
        <View style={styles.sectionContent}>
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="create" size={22} color="#2E714A" />
              <Text style={styles.actionText}>{t('editProfile')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#ccc" />
          </TouchableOpacity>

          <View style={styles.separator} />

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('ChangePassword')}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="lock-closed" size={22} color="#2E714A" />
              <Text style={styles.actionText}>{t('changePassword')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#ccc" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Logout Button */}
      {/* <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out" size={22} color="#2E714A" />
        <Text style={styles.logoutText}>{t('logout')}</Text>
      </TouchableOpacity> */}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2E714A',
  },
  backArrowContainer: {
    paddingTop: 50,
    paddingLeft: 20,
    paddingBottom: 10,
    marginBottom: '20%',
  },
  backArrow: {
    position: 'absolute',
    top: 50,
    left: 20,
    borderWidth: 1,
    borderColor: '#1C4320',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 8,
    marginTop: 15,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffffb1',
    marginBottom: 10,
    paddingHorizontal: 20,
    marginLeft: 20,
  },
  sectionContent: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    borderBottomEndRadius: 13,
    borderBottomStartRadius: 13,
    borderColor: '#ffffffb1',
    borderWidth: 1,
    borderRadius: 16,
    marginHorizontal: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  infoContent: {
    flex: 1,
    marginLeft: 15,
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 37,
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
    borderColor: '#2E714A',
  },
  logoutText: {
    color: '#2E714A',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
});

export default AccountInfoScreen;
