import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Action, Field, ui } from './ServicePage';
import { mobile, lookup } from '../services/contact';
import { paymentRequest } from '../services/payment';

export default function PayContact() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [numbers, setNumbers] = useState([]);
  const [recipient, setRecipient] = useState(null);
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const phone = mobile(input);

  function change(value) {
    setInput(value);
    setNumbers([]);
    setAddress('');
    setRecipient(null);
    setError('');
  }

  async function pick() {
    setBusy(true);
    setError('');
    try {
      const Contacts = require('expo-contacts');
      if (!(await Contacts.requestPermissionsAsync()).granted) {
        return setError('Contacts access is off. Enter a mobile number instead.');
      }
      const contact = await Contacts.Contact.presentPicker();
      if (!contact) return;
      const options = [...new Set((await contact.getPhones()).map(p => mobile(p.number)).filter(Boolean))];
      change(options.length === 1 ? options[0] : '');
      if (!options.length) setError('This contact has no valid Indian mobile number.');
      if (options.length > 1) setNumbers(options);
    } catch {
      setError('Cannot open contacts. Enter a mobile number instead.');
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    if (!phone) return setError('Enter a valid 10-digit Indian mobile number.');
    setBusy(true);
    setError('');
    try {
      setRecipient(await lookup(phone, await SecureStore.getItemAsync('user_token')));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function proceed() {
    const upiData = recipient.kind === 'glb'
      ? JSON.stringify({ pa: recipient.pa, pn: recipient.pn })
      : address.trim();
    const params = { flowType: 'upi', upiData };
    const payment = paymentRequest(params);
    if (payment.error || (recipient.kind === 'external' && (payment.internal || payment.recipient !== upiData))) {
      return setError('Enter the recipient’s external bank UPI ID.');
    }
    router.push({ pathname: '/upi-screen', params });
  }

  return (
    <View style={ui.card}>
      {!recipient ? (
        <>
          <Field label="Mobile number" keyboardType="phone-pad" value={input} editable={!busy}
            onChangeText={change} placeholder="10-digit mobile number" />
          {Platform.OS !== 'web' && <Action secondary label="Choose from contacts" onPress={pick} disabled={busy} />}
          {numbers.map(n => <Action key={n} secondary label={n} onPress={() => change(n)} disabled={busy} />)}
          <Text style={ui.note}>Only the number you submit is checked for a GLB Pay account.</Text>
          <Action label={busy ? 'Please wait…' : 'Check number'} onPress={check} disabled={busy || !input.trim()} />
        </>
      ) : (
        <>
          <Text style={ui.label}>+91 {phone}</Text>
          {recipient.kind === 'glb' ? (
            <View style={ui.stack}>
              <Text style={ui.label}>{recipient.pn || 'GLB Pay'}</Text>
              <Text style={ui.note}>{recipient.pa}</Text>
              <Text style={ui.note}>Confirm the recipient before making this direct GLB transfer.</Text>
            </View>
          ) : (
            <>
              <Text style={ui.note}>No primary GLB ID matched. Confirm the bank UPI ID with your contact. External payments go to an admin for review after you enter your PIN.</Text>
              <Field label="Recipient’s UPI ID" placeholder="name@bank" value={address}
                autoCapitalize="none" onChangeText={v => { setAddress(v); setError(''); }} />
            </>
          )}
          <Action label="Continue to amount" onPress={proceed} disabled={recipient.kind === 'external' && !address.trim()} />
          <Action secondary label="Change number" onPress={() => change('')} />
        </>
      )}
      {!!error && <Text accessibilityRole="alert" style={ui.sample}>{error}</Text>}
      <Action secondary label="Scan QR code" disabled={busy} onPress={() => router.push('/scan-qr')} />
    </View>
  );
}
