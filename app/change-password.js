import React, { useState } from 'react';
import {
  ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

function PasswordField({ label, value, onChangeText, current, disabled }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          accessibilityLabel={label}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={current ? 'current-password' : 'new-password'}
          editable={!disabled}
          value={value}
          onChangeText={onChangeText}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          onPress={() => setVisible(!visible)}
          style={styles.eye}
        >
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color="#495574" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ChangePassword() {
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  }

  async function submit() {
    if (saving) return;
    Keyboard.dismiss();
    if (!oldPassword.trim() || !password.trim() || !confirmation) {
      return Alert.alert('Please fill in all three fields.');
    }
    if (password !== password.trim()) {
      return Alert.alert('Remove spaces at the start or end of your new password.');
    }
    if (password === oldPassword) {
      return Alert.alert('Choose a password different from your current one.');
    }
    if (password !== confirmation) {
      return Alert.alert('New passwords do not match.');
    }

    setSaving(true);
    try {
      const token = await SecureStore.getItemAsync('user_token');
      if (!token) return router.replace('/login');

      const response = await fetch('https://glbpay-master.onrender.com/api/app/change-password', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ old_password: oldPassword, new_password: password }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        return Alert.alert('Session expired', 'Sign in again to change your password.', [
          { text: 'Sign in', onPress: async () => {
            await SecureStore.deleteItemAsync('user_token');
            router.replace('/login');
          } },
        ]);
      }
      if (!response.ok || !result?.msg) {
        return Alert.alert('Could not change password', result?.msg || 'Please try again later.');
      }

      setOldPassword('');
      setPassword('');
      setConfirmation('');
      Alert.alert('Password changed', 'Use your new password the next time you log in.', [
        { text: 'OK', onPress: goBack },
      ]);
    } catch {
      Alert.alert('Could not confirm the change', 'Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <TouchableOpacity onPress={goBack} accessibilityLabel="Back" accessibilityRole="button" hitSlop={10}>
              <Ionicons name="arrow-back" size={26} color="#1C3383" />
            </TouchableOpacity>
            <Text style={styles.title}>Change Password</Text>
          </View>
          <Text style={styles.note}>This changes your login password. Your UPI PIN stays the same.</Text>
          <PasswordField current label="Current password" value={oldPassword} onChangeText={setOldPassword} disabled={saving} />
          <PasswordField label="New password" value={password} onChangeText={setPassword} disabled={saving} />
          <PasswordField label="Confirm new password" value={confirmation} onChangeText={setConfirmation} disabled={saving} />
          <TouchableOpacity accessibilityRole="button" disabled={saving} style={styles.button} onPress={submit}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Change Password</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F7FC' },
  content: { padding: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: '#1C3383' },
  note: { color: '#495574', lineHeight: 21, marginVertical: 20 },
  field: { marginBottom: 18 },
  label: { color: '#182449', fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#CCD4E6', borderRadius: 12 },
  input: { flex: 1, padding: 14, minHeight: 52, fontSize: 16, color: '#182449' },
  eye: { padding: 14 },
  button: { backgroundColor: '#1C3383', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
