import React, { useState } from 'react';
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
import { updateProfile } from '../../store/slices/authSlice';
import { firebaseAuthService } from '../../services/firebaseAuthService';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { validateForm } from '../../utils/validation';

const EditProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    surname: user?.surname || '',
    email: user?.email || '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (data) => {
    const errors = {};

    if (!data.name?.trim()) {
      errors.name = t('nameRequired');
    }

    if (!data.surname?.trim()) {
      errors.surname = t('surnameRequired');
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  };

  const handleSave = async () => {
    const validation = validateForm(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setLoading(true);
    try {
      const response = await firebaseAuthService.updateProfile(formData);
      dispatch(updateProfile(response.user));
      Alert.alert(t('success'), t('profileUpdated'));
      navigation.goBack();
    } catch (error) {
      Alert.alert(t('error'), error.message || t('updateFailed'));
    } finally {
      setLoading(false);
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

      {/* Form */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('editProfile')}</Text>
        <View style={styles.sectionContent}>
          <Input
            label={t('name')}
            value={formData.name}
            onChangeText={(value) => handleInputChange('name', value)}
            placeholder={t('enterName')}
            error={errors.name}
          />

          <Input
            label={t('surname')}
            value={formData.surname}
            onChangeText={(value) => handleInputChange('surname', value)}
            placeholder={t('enterSurname')}
            error={errors.surname}
          />

          <Input
            label={t('email')}
            value={formData.email}
            onChangeText={(value) => handleInputChange('email', value)}
            placeholder={t('enterEmail')}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            editable={false}
          />

          <View style={styles.buttonContainer}>
            <Button
              title={t('save')}
              onPress={handleSave}
              loading={loading}
              style={styles.saveButton}
            />
          </View>
        </View>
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
    paddingVertical: 20,
    borderBottomEndRadius: 13,
    borderBottomStartRadius: 13,
    borderColor: '#ffffffb1',
    borderWidth: 1,
    borderRadius: 16,
    marginHorizontal: 20,
  },
  buttonContainer: {
    marginTop: 20,
  },
  saveButton: {
    marginHorizontal: 0,
  },
});

export default EditProfileScreen;
