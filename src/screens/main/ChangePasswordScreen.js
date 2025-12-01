import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { firebaseAuthService as authService } from '../../services/firebaseAuthService';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const ChangePasswordScreen = ({ navigation }) => {
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.currentPassword) {
      newErrors.currentPassword = t('currentPasswordRequired');
    }

    if (!formData.newPassword) {
      newErrors.newPassword = t('newPasswordRequired');
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = t('passwordMinLength');
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = t('confirmPasswordRequired');
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = t('passwordMismatch');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      await authService.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      Alert.alert(t('success'), t('passwordChanged'));
      navigation.goBack();
    } catch (error) {
      Alert.alert(t('error'), error.message || t('changePasswordFailed'));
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
        <Text style={styles.sectionTitle}>{t('changePassword')}</Text>
        <View style={styles.sectionContent}>
          <Input
            label={t('currentPassword')}
            value={formData.currentPassword}
            onChangeText={(value) => handleInputChange('currentPassword', value)}
            placeholder={t('enterCurrentPassword')}
            secureTextEntry
            error={errors.currentPassword}
          />

          <Input
            label={t('newPassword')}
            value={formData.newPassword}
            onChangeText={(value) => handleInputChange('newPassword', value)}
            placeholder={t('enterNewPassword')}
            secureTextEntry
            error={errors.newPassword}
          />

          <Input
            label={t('confirmPassword')}
            value={formData.confirmPassword}
            onChangeText={(value) => handleInputChange('confirmPassword', value)}
            placeholder={t('confirmNewPassword')}
            secureTextEntry
            error={errors.confirmPassword}
          />

          <View style={styles.buttonContainer}>
            <Button
              title={t('changePassword')}
              onPress={handleChangePassword}
              loading={loading}
              style={styles.changeButton}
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
  changeButton: {
    marginHorizontal: 0,
  },
});

export default ChangePasswordScreen;
