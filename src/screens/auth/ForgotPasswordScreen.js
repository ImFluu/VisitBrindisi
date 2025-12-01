import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { mockAuthService } from '../../services/authService';
import { validateForm } from '../../utils/validation';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import LanguageSelector from '../../components/ui/LanguageSelector';

const ForgotPasswordScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { t } = useTranslation();

  const handleResetPassword = async () => {
    // Validate form
    const validation = validateForm({ email });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      await mockAuthService.forgotPassword(email);
      Alert.alert(
        'Email Inviata',
        'Controlla la tua email per il link di reset della password',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Login'),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Errore', error.message || 'Errore durante il reset della password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Recupera Password</Text>
          <Text style={styles.description}>
            Inserisci la tua email per ricevere il link di reset della password
          </Text>
        </View>

        <View style={styles.form}>
          {/* <Text style={styles.description}>
            Inserisci la tua email per ricevere il link di reset della password
          </Text> */}

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="inserisci la tua email"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            icon="mail"
          />

          <Button
            title="INVIA LINK DI RESET"
            onPress={handleResetPassword}
            loading={loading}
            disabled={loading}
            style={styles.resetBtn}
          />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.backLink}>← Torna al Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
    color: '#333',
  },
  form: {
    marginBottom: 30,
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  footer: {
    alignItems: 'center',
  },
  backLink: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500',
  },
  resetBtn: {
    borderRadius: 24,
  },
});

import { TouchableOpacity } from 'react-native';
export default ForgotPasswordScreen;