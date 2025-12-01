import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

const PrivacyScreen = ({ navigation }) => {
  const { t } = useTranslation();
  useEffect(() => {
    if (!navigation) return;
    navigation.setOptions({ headerShown: false });
  }, [navigation]);
  return (
    <ScrollView style={styles.container}>
      {/* Back Arrow */}
      <View style={styles.backArrowContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backArrow}>
          <Ionicons name="arrow-back" size={24} color="#1C4320" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title}>{t('privacy')}</Text>

        <Text style={styles.sectionTitle}>1. {t('introduction')}</Text>
        <Text style={styles.text}>
          {t('privacyIntro')}
        </Text>

        <Text style={styles.sectionTitle}>2. {t('dataCollected')}</Text>
        <Text style={styles.text}>
          {t('dataCollectedDesc')}
        </Text>
        <Text style={styles.bullet}>• {t('registrationInfo')}</Text>
        <Text style={styles.bullet}>• {t('usageData')}</Text>
        <Text style={styles.bullet}>• {t('deviceInfo')}</Text>
        <Text style={styles.bullet}>• {t('locationData')}</Text>

        <Text style={styles.sectionTitle}>3. {t('dataUsage')}</Text>
        <Text style={styles.text}>
          {t('dataUsageDesc')}
        </Text>
        <Text style={styles.bullet}>• {t('provideServices')}</Text>
        <Text style={styles.bullet}>• {t('personalizeExperience')}</Text>
        <Text style={styles.bullet}>• {t('communicateUsers')}</Text>
        <Text style={styles.bullet}>• {t('ensureSecurity')}</Text>

        <Text style={styles.sectionTitle}>4. {t('dataSharing')}</Text>
        <Text style={styles.text}>
          {t('dataSharingDesc')}
        </Text>
        <Text style={styles.bullet}>• {t('userConsent')}</Text>
        <Text style={styles.bullet}>• {t('legalObligations')}</Text>
        <Text style={styles.bullet}>• {t('protectRights')}</Text>

        <Text style={styles.sectionTitle}>5. {t('dataSecurity')}</Text>
        <Text style={styles.text}>
          {t('dataSecurityDesc')}
        </Text>

        <Text style={styles.sectionTitle}>6. {t('userRights')}</Text>
        <Text style={styles.text}>
          {t('userRightsDesc')}
        </Text>
        <Text style={styles.bullet}>• {t('accessData')}</Text>
        <Text style={styles.bullet}>• {t('rectifyData')}</Text>
        <Text style={styles.bullet}>• {t('deleteData')}</Text>
        <Text style={styles.bullet}>• {t('objectTreatment')}</Text>

        <Text style={styles.sectionTitle}>7. {t('contacts')}</Text>
        <Text style={styles.text}>
          {t('privacyContacts')}
        </Text>

        <Text style={styles.sectionTitle}>8. {t('updates')}</Text>
        <Text style={styles.text}>
          {t('privacyUpdates')}
        </Text>

        <Text style={styles.lastUpdate}>{t('lastUpdate')}: {new Date().toLocaleDateString('it-IT')}</Text>
      </View>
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
  content: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E714A',
    marginTop: 20,
    marginBottom: 10,
  },
  text: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 10,
  },
  bullet: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginLeft: 20,
    marginBottom: 5,
  },
  lastUpdate: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 30,
    marginBottom: 20,
  },
});

export default PrivacyScreen;
