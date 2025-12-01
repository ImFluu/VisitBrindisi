import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { registerStart, registerSuccess, registerFailure } from '../../store/slices/authSlice';
import { firebaseAuthService } from '../../services/firebaseAuthService';
import { validateForm } from '../../utils/validation';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import LanguageSelector from '../../components/ui/LanguageSelector';

const RegisterScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    surname: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const dispatch = useDispatch();
  const { loading } = useSelector(state => state.auth);
  const { t } = useTranslation();

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleRegister = async () => {
    // Validate form
    const validation = validateForm(formData);

    // Additional validation for confirm password
    if (formData.password !== formData.confirmPassword) {
      validation.errors.confirmPassword = 'Le password non coincidono';
      validation.isValid = false;
    }

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    dispatch(registerStart());

    try {
      const { confirmPassword, ...userData } = formData;
      const result = await firebaseAuthService.register(userData);
      dispatch(registerSuccess(result.user));
      Alert.alert('Successo', 'Registrazione completata con successo!');
      // Navigation will automatically switch to MainTabs due to isAuthenticated change
    } catch (error) {
      dispatch(registerFailure(error.message));
      Alert.alert('Errore', error.message || 'Errore durante la registrazione');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('register')}</Text>
          <LanguageSelector />
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            value={formData.email}
            onChangeText={(value) => handleChange('email', value)}
            placeholder="inserisci la tua email"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            icon="mail"
            labelColor="#fff"
          />

          <Input
            label="Nome"
            value={formData.name}
            onChangeText={(value) => handleChange('name', value)}
            placeholder="inserisci il tuo nome"
            error={errors.name}
            icon="person"
            labelColor="#fff"
          />

          <Input
            label="Cognome"
            value={formData.surname}
            onChangeText={(value) => handleChange('surname', value)}
            placeholder="inserisci il tuo cognome"
            error={errors.surname}
            icon="person"
            labelColor="#fff"
          />

          <Input
            label="Password"
            value={formData.password}
            onChangeText={(value) => handleChange('password', value)}
            placeholder="scegli una password"
            secureTextEntry
            error={errors.password}
            icon="lock-closed"
            labelColor="#fff"
          />

          <Input
            label="Conferma Password"
            value={formData.confirmPassword}
            onChangeText={(value) => handleChange('confirmPassword', value)}
            placeholder="conferma la password"
            secureTextEntry
            error={errors.confirmPassword}
            icon="lock-closed"
            labelColor="#fff"
          />

          <Button
            title={t('continue')}
            onPress={handleRegister}
            loading={loading}
            disabled={loading}
            style={styles.continueBtn}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('haveAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}>{t('login')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C4320',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#fff',
  },
  form: {
    marginBottom: 30,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
  },
  loginLink: {
    color: '#2E714A',
    fontSize: 14,
    fontWeight: 'bold',
  },
  continueBtn: {
    borderRadius: 24,
  },
});

export default RegisterScreen;
