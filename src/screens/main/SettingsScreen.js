import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { setLanguage } from '../../store/slices/languageSlice';
import { logout } from '../../store/slices/authSlice';
import { toggleDarkMode } from '../../store/slices/darkModeSlice';
import LanguageSelector from '../../components/ui/LanguageSelector';
import i18n from '../../utils/i18n';
import { firebaseAuthService } from '../../services/firebaseAuthService';

const SettingsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { currentLanguage } = useSelector(state => state.language);
  const { isDarkMode } = useSelector(state => state.darkMode);
  const { t } = useTranslation();
  const [notifications, setNotifications] = React.useState(true);

  const handleLanguageChange = (languageCode) => {
    dispatch(setLanguage(languageCode));
    Alert.alert(t('success'), t('languageChanged'));
  };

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

  const settingsSections = [
    {
      title: t('accountSection'),
      items: [
        {
          id: 1,
          title: t('accountInfo'),
          icon: 'person',
          type: 'navigate',
          screen: 'AccountInfo',
        },
        // {
        //   id: 2,
        //   title: t('editProfile'),
        //   icon: 'create',
        //   type: 'navigate',
        //   screen: 'EditProfile',
        // },
        // {
        //   id: 3,
        //   title: t('changePassword'),
        //   icon: 'lock-closed',
        //   type: 'navigate',
        //   screen: 'ChangePassword',
        // },
      ],
    },
    {
      title: t('preferencesSection'),
      items: [
        {
          id: 4,
          title: t('language'),
          icon: 'language',
          type: 'language',
          value: currentLanguage,
        },
        // {
        //   id: 5,
        //   title: 'Notifiche',
        //   icon: 'notifications',
        //   type: 'switch',
        //   value: notifications,
        //   onValueChange: setNotifications,
        // },
        // {
        //   id: 6,
        //   title: 'Modalità Scura',
        //   icon: 'moon',
        //   type: 'switch',
        //   value: isDarkMode,
        //   onValueChange: () => dispatch(toggleDarkMode()),
        // },
      ],
    },
    {
      title: t('privacySecuritySection'),
      items: [
        {
          id: 7,
          title: t('privacy'),
          icon: 'shield-checkmark',
          type: 'navigate',
          screen: 'Privacy',
        },
        {
          id: 8,
          title: t('termsConditions'),
          icon: 'document-text',
          type: 'navigate',
          screen: 'Terms',
        },
        // {
        //   id: 9,
        //   title: 'Aiuto e Supporto',
        //   icon: 'help-circle',
        //   type: 'navigate',
        //   screen: 'Support',
        // },
      ],
    },
  ];

  const renderSettingItem = (item) => {
    switch (item.type) {
      case 'navigate':
        return (
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigation.navigate(item.screen)}
          >
            <View style={styles.settingLeft}>
              <Ionicons name={item.icon} size={22} color="#2E714A" />
              <Text style={styles.settingText}>{item.title}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#ccc" />
          </TouchableOpacity>
        );

      case 'switch':
        return (
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name={item.icon} size={22} color="#2E714A" />
              <Text style={styles.settingText}>{item.title}</Text>
            </View>
            <Switch
              value={item.value}
              onValueChange={item.onValueChange}
              trackColor={{ false: '#f0f0f0', true: '#2E714A' }}
              thumbColor={item.value ? '#fff' : '#f4f3f4'}
            />
          </View>
        );

      case 'language':
        return (
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name={item.icon} size={22} color="#2E714A" />
              <Text style={styles.settingText}>{item.title}</Text>
            </View>
            <LanguageSelector />
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Back Arrow */}
      <View style={styles.backArrowContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backArrow}>
          <Ionicons name="arrow-back" size={24} color="#1C4320" />
        </TouchableOpacity>
      </View>

      {/* Settings Sections */}
      {settingsSections.map(section => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.sectionContent}>
            {section.items.map(item => (
              <View key={item.id}>
                {renderSettingItem(item)}
                {item.id !== section.items[section.items.length - 1].id && (
                  <View style={styles.separator} />
                )}
              </View>
            ))}
          </View>
        </View>
      ))}

      {/* App Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('appSection')}</Text>
        <View style={styles.sectionContent}>
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="information-circle" size={22} color="#2E714A" />
              <Text style={styles.settingText}>{t('version')}</Text>
            </View>
            <Text style={styles.versionText}>Beta Test 1.0.0</Text>
          </View>
        </View>
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out" size={22} color="#2E714A" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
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
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  versionText: {
    fontSize: 14,
    color: '#666',
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 37, // icon width + margin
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

export default SettingsScreen;
