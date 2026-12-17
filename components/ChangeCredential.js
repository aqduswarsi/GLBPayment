import { colors, spacing, radius, fontSizes } from '../constants/theme';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

function PasswordField({ label, value, onChangeText, current, disabled, pin }) {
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
          keyboardType={pin ? 'number-pad' : 'default'}
          maxLength={pin ? 4 : undefined}
          autoComplete={pin ? 'off' : current ? 'current-password' : 'new-password'}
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
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ChangeCredential({ pin = false }) {
  const label = pin ? 'MPIN' : 'password';
  const title = pin ? 'Change MPIN' : 'Change Password';
  const [accounts, setAccounts] = useState(null);
  const [accountNumber, setAccountNumber] = useState(null);
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);

  function selectAccount(number) {
    setAccountNumber(number);
    setOldPassword('');
    setPassword('');
    setConfirmation('');
  }

  useEffect(() => {
    if (!pin) return;
    let active = true;
    async function loadAccounts() {
      const token = await SecureStore.getItemAsync('user_token');
      if (!token) return router.replace('/login');
      const response = await fetch('https://glbpay-master.onrender.com/api/app/get-all-active-upi', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!active) return;
      if (response.status === 401 || response.status === 403) {
        await SecureStore.deleteItemAsync('user_token');
        return router.replace('/login');
      }
      if (response.status === 404) return setAccounts([]);
      const result = await response.json();
      if (!response.ok || !Array.isArray(result?.data)) throw new Error();
      if (active) {
        setAccounts(result.data);
        setAccountNumber(result.data[0]?.saving_number);
      }
    }
    loadAccounts().catch(() => {
      if (active) Alert.alert('Could not load accounts', 'Check your connection.', [
        { text: 'Back', onPress: goBack },
        { text: 'Retry', onPress: () => active && loadAccounts().catch(goBack) },
      ]);
    });
    return () => { active = false; };
  }, [pin, router]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  }

  async function submit() {
    if (saving || (pin && !accountNumber)) return;
    Keyboard.dismiss();
    if (pin && ![oldPassword, password, confirmation].every(value => /^\d{4}$/.test(value))) {
      return Alert.alert('Enter all three 4-digit PINs.');
    }
    if (!oldPassword.trim() || !password.trim() || !confirmation) {
      return Alert.alert('Please fill in all three fields.');
    }
    if (password !== password.trim()) {
      return Alert.alert('Remove spaces at the start or end of your new password.');
    }
    if (password === oldPassword) {
      return Alert.alert(`Choose a different ${label}.`);
    }
    if (password !== confirmation) {
      return Alert.alert(`New ${label}s do not match.`);
    }

    setSaving(true);
    try {
      const token = await SecureStore.getItemAsync('user_token');
      if (!token) return router.replace('/login');

      const response = await fetch(`https://glbpay-master.onrender.com/api/app/change-${pin ? 'mpin' : 'password'}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(pin
          ? { accountNumber, oldPin: oldPassword, newPin: password, confirmPin: confirmation }
          : { old_password: oldPassword, new_password: password }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        return Alert.alert('Session expired', `Sign in again to change your ${label}.`, [
          { text: 'Sign in', onPress: async () => {
            await SecureStore.deleteItemAsync('user_token');
            router.replace('/login');
          } },
        ]);
      }
      if (!response.ok || !result?.msg) {
        return Alert.alert(`Could not change ${label}`, result?.msg || 'Please try again later.');
      }

      setOldPassword('');
      setPassword('');
      setConfirmation('');
      Alert.alert(pin ? 'MPIN changed' : 'Password changed', pin ? 'Use your new MPIN for this account.' : 'Use your new password the next time you log in.', [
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
              <Ionicons name="arrow-back" size={26} color={colors.primary} />
            </TouchableOpacity>
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.note}>{pin
            ? 'Your MPIN is the 4-digit UPI PIN for the selected account.'
            : 'This changes your login password. Your UPI PIN stays the same.'}</Text>
          {pin && !accounts && <ActivityIndicator color={colors.primary} />}
          {pin && accounts?.length === 0 && <Text style={styles.label}>Activate UPI on a bank account first.</Text>}
          {pin && accounts?.map(({ saving_number: number, branch }) => (
            <TouchableOpacity key={number} accessibilityRole="radio"
              accessibilityState={{ checked: number === accountNumber }}
              disabled={saving} onPress={() => selectAccount(number)}
              style={[styles.row, styles.field, { padding: 14, gap: 10 }]}>
              <Ionicons name={number === accountNumber ? 'radio-button-on' : 'radio-button-off'} size={22} color={colors.primary} />
              <Text style={{ flex: 1 }}>{branch || 'GLB Pay Savings'} •••• {String(number).slice(-4)}</Text>
            </TouchableOpacity>
          ))}
          {(!pin || !!accountNumber) && <View key={accountNumber}>
            <PasswordField current pin={pin} label={`Current ${label}`} value={oldPassword} onChangeText={setOldPassword} disabled={saving} />
            <PasswordField pin={pin} label={`New ${label}`} value={password} onChangeText={setPassword} disabled={saving} />
            <PasswordField pin={pin} label={`Confirm new ${label}`} value={confirmation} onChangeText={setConfirmation} disabled={saving} />
            <TouchableOpacity accessibilityRole="button" disabled={saving} style={styles.button} onPress={submit}>
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>{title}</Text>}
            </TouchableOpacity>
          </View>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white},
  content: { padding: spacing.xl},
  header: { paddingVertical: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: fontSizes.title, fontWeight: '700', color: colors.deep},
  note: { backgroundColor: colors.peach, padding: spacing.lg, borderRadius: radius.md, marginTop: spacing.sm, marginBottom: spacing.xxl, color: colors.primary, lineHeight: 21, marginVertical: spacing.xl },
  field: { marginBottom: spacing.xl},
  label: { fontSize: fontSizes.body, color: colors.deep, fontWeight: '600', marginBottom: spacing.sm },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.stroke, borderRadius: radius.md},
  input: { flex: 1, padding: 14, minHeight: 52, fontSize: fontSizes.input, color: colors.ink },
  eye: { padding: 14 },
  button: { minHeight: 52, backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.lg, alignItems: 'center', marginTop: 10 },
  buttonText: { color: colors.white, fontSize: fontSizes.input, fontWeight: '700' },
});
