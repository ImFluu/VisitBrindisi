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

const TermScreen = ({ navigation }) => {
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
        <Text style={styles.title}>{t('termsConditions')}</Text>

        <Text style={styles.sectionTitle}>1. {t('acceptanceTerms')}</Text>
        <Text style={styles.text}>
          {t('acceptanceTermsDesc')}
        </Text>

        <Text style={styles.sectionTitle}>2. {t('serviceDescription')}</Text>
        <Text style={styles.text}>
          {t('serviceDescriptionDesc')}
        </Text>

        <Text style={styles.sectionTitle}>3. {t('registrationAccount')}</Text>
        <Text style={styles.text}>
          {t('registrationAccountDesc')}
        </Text>

        <Text style={styles.sectionTitle}>4. {t('acceptableUse')}</Text>
        <Text style={styles.text}>
          {t('acceptableUseDesc')}
        </Text>
        <Text style={styles.bullet}>• {t('violateIntellectual')}</Text>
        <Text style={styles.bullet}>• {t('spreadIllegal')}</Text>
        <Text style={styles.bullet}>• {t('unauthorizedAccess')}</Text>
        <Text style={styles.bullet}>• {t('interfereOperation')}</Text>

        <Text style={styles.sectionTitle}>5. {t('bookingsPayments')}</Text>
        <Text style={styles.text}>
          {t('bookingsPaymentsDesc')}
        </Text>

        <Text style={styles.sectionTitle}>6. {t('intellectualProperty')}</Text>
        <Text style={styles.text}>
          {t('intellectualPropertyDesc')}
        </Text>

        <Text style={styles.sectionTitle}>7. {t('liabilityLimitation')}</Text>
        <Text style={styles.text}>
          {t('liabilityLimitationDesc')}
        </Text>

        <Text style={styles.sectionTitle}>8. {t('termsModifications')}</Text>
        <Text style={styles.text}>
          {t('termsModificationsDesc')}
        </Text>

        <Text style={styles.sectionTitle}>9. {t('applicableLaw')}</Text>
        <Text style={styles.text}>
          {t('applicableLawDesc')}
        </Text>

        <Text style={styles.sectionTitle}>10. {t('contacts')}</Text>
        <Text style={styles.text}>
          {t('termsContacts')}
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

export default TermScreen;
