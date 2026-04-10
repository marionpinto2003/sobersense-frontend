import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { getUserByEmail, loginUser, saveCurrentUser } from '../storage';

export default function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSubmit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (!trimmedEmail) {
      Alert.alert('Error', 'Enter your email.');
      return;
    }

    if (!password.trim()) {
      Alert.alert('Error', 'Enter your password.');
      return;
    }

    if (mode === 'signup') {
      if (!trimmedName) {
        Alert.alert('Error', 'Enter your name.');
        return;
      }

      if (password.length < 4) {
        Alert.alert('Error', 'Password must be at least 4 characters.');
        return;
      }

      if (password !== confirmPassword) {
        Alert.alert('Error', 'Passwords do not match.');
        return;
      }

      const existingUser = await getUserByEmail(trimmedEmail);
      if (existingUser) {
        Alert.alert('Error', 'An account with this email already exists.');
        return;
      }

      await saveCurrentUser({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });

      router.replace('/(tabs)');
      return;
    }

    const result = await loginUser(trimmedEmail, password);

    if (!result.ok) {
      Alert.alert('Login failed', result.error);
      return;
    }

    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SoberSense</Text>
      <Text style={styles.subtitle}>
        {mode === 'login' ? 'Login to continue' : 'Create your local account'}
      </Text>

      <View style={styles.switchRow}>
        <Pressable
          style={[styles.switchButton, mode === 'login' && styles.switchButtonActive]}
          onPress={() => setMode('login')}
        >
          <Text
            style={[styles.switchText, mode === 'login' && styles.switchTextActive]}
          >
            Login
          </Text>
        </Pressable>

        <Pressable
          style={[styles.switchButton, mode === 'signup' && styles.switchButtonActive]}
          onPress={() => setMode('signup')}
        >
          <Text
            style={[styles.switchText, mode === 'signup' && styles.switchTextActive]}
          >
            Sign Up
          </Text>
        </Pressable>
      </View>

      {mode === 'signup' && (
        <TextInput
          placeholder="Full name"
          placeholderTextColor="#6B7280"
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
      )}

      <TextInput
        placeholder="Email"
        placeholderTextColor="#6B7280"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#6B7280"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />

      {mode === 'signup' && (
        <TextInput
          placeholder="Confirm password"
          placeholderTextColor="#6B7280"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          style={styles.input}
        />
      )}

      <Pressable style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>
          {mode === 'login' ? 'Login' : 'Create Account'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F6F7FB',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    color: '#6B7280',
    marginBottom: 20,
  },
  switchRow: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  switchButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
  },
  switchButtonActive: {
    backgroundColor: '#111827',
  },
  switchText: {
    textAlign: 'center',
    fontWeight: '600',
    color: '#374151',
  },
  switchTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 12,
    color: '#111827',
  },
  button: {
    backgroundColor: '#111827',
    padding: 14,
    borderRadius: 10,
    marginTop: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
  },
});
