import OtherBank from '../components/OtherBank';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Action, Choice, Field, ServicePage, ui } from '../components/ServicePage';
import { lookupAccount, validAccount } from '../services/accountRecipient';

function Recipient({ accountNumber }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const token = await SecureStore.getItemAsync('user_token');
        const holder = await lookupAccount(accountNumber, token, signal);
        if (!signal.aborted) setName(holder);
      } catch (err) {
        if (active) setError(signal.aborted ? 'Verification timed out. Please retry.' :
          err instanceof TypeError ? 'Check your connection and retry.' : err.message);
      } finally {
        clearTimeout(timeout);
      }
    }, 350);
    let active = true;
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [accountNumber, attempt]);

  if (error) return (
    <View style={ui.stack}>
      <Text accessibilityLiveRegion="polite" style={ui.note}>{error}</Text>
      <Action secondary label="Retry" onPress={() => { setError(''); setAttempt(n => n + 1); }} />
    </View>
  );
  if (!name) return <ActivityIndicator accessibilityLabel="Checking GLB account" />;
  return (
    <View style={ui.card}>
      <Text style={ui.note}>Verified GLB account holder</Text>
      <Text accessibilityLiveRegion="polite" style={ui.label}>{name}</Text>
      <Action label="Pay" onPress={() => router.push({
        pathname: '/upi-screen',
        params: { flowType: 'bank', destination: 'glb', accountNumber, receiverName: name },
      })} />
    </View>
  );
}

export default function BankTransfer() {
  const router = useRouter();
  const [bank, setBank] = useState('GLB Pay');
  const { repeatAccount } = useLocalSearchParams();
  const initial = validAccount(repeatAccount) ? repeatAccount : '';
  const [number, setNumber] = useState(initial);
  const [confirm, setConfirm] = useState(initial);
  return (
    <ServicePage title="Bank transfer">
      <Choice label="Recipient bank" items={['GLB Pay', 'Other bank']} value={bank} onChange={setBank} />
      {bank === 'GLB Pay' ? <>
        <View style={ui.card}>
          <Field label="GLB savings account number" value={number} keyboardType="number-pad"
            onChangeText={value => { setNumber(value); setConfirm(''); }} />
          <Field label="Re-enter account number" value={confirm} keyboardType="number-pad"
            onChangeText={setConfirm} />
          {!!number && !validAccount(number) && <Text style={ui.note}>Enter a valid GLB account number.</Text>}
          {!!confirm && number !== confirm && <Text style={ui.note}>Account numbers do not match.</Text>}
        </View>
        {validAccount(number) && number === confirm && <Recipient key={number} accountNumber={number} />}
      </> : <OtherBank />}
      <Action secondary label="Other bank receipts" onPress={() => router.push('/bank-receipts')} />
    </ServicePage>
  );
}
