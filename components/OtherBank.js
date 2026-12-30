import React, { useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Choice, Field, Resource, ui } from './ServicePage';
import { bankApi, loadSources } from '../services/bankTransfer';
import { validAmount } from '../services/payment';
import { money } from '../services/history';

function Form({ sources }) {
  const router = useRouter();
  const accounts = sources.data.map(row => String(row.saving_number));
  const [source, setSource] = useState(accounts[0]);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [bank, setBank] = useState(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const validIfsc = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc);

  useEffect(() => {
    if (!validIfsc) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 10000);
    fetch('https://ifsc.razorpay.com/' + ifsc, { signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        if (!active) return;
        if (data?.IFSC === ifsc && data.BANK && data.BRANCH) setBank(data);
        else setError('Check the IFSC code.');
      })
      .catch(() => { if (active) setError('Could not verify IFSC.'); })
      .finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [validIfsc, ifsc, attempt]);

  async function send() {
    if (lock.current || !/^\d{4}$/.test(pin)) return;
    lock.current = true;
    setBusy(true);
    setPin('');
    const paymentId = sources.paymentId;
    try {
      const result = await bankApi('other-bank', {
        paymentId, senderAccountNumber: source, receiverAccountNumber: number,
        receiverName: name.trim(), ifscCode: ifsc, bankName: bank.BANK,
        branch: bank.BRANCH, amount: Number(amount), note: note.trim(), upiPin: pin,
      });
      if (result.paymentId !== paymentId) throw new Error();
    } catch (err) {
      if (err.definitive) {
        lock.current = false;
        setBusy(false);
        return Alert.alert('Cannot transfer', err.message);
      }
      Alert.alert('Check bank history', 'Could not confirm the transfer. Check the reference before trying again.');
    }
    router.replace({ pathname: '/bank-receipts', params: { id: paymentId } });
  }

  if (review) return (
    <View style={ui.card}>
      <Text style={ui.note}>From GLB Pay •••• {source.slice(-4)}</Text>
      <Text style={ui.price}>{money(amount)}</Text>
      <Text style={ui.label}>{name.trim()} · {number}</Text>
      <Text style={ui.label}>{bank.BANK} · {bank.BRANCH}</Text>
      <Text style={ui.note}>IFSC {ifsc}</Text>
      {!!note.trim() && <Text style={ui.note}>{note.trim()}</Text>}
      <Text style={ui.note}>Verify the account number and IFSC. The name is entered manually. This amount will be held until the transfer is settled.</Text>
      <Field label="4-digit GLB PIN" secureTextEntry keyboardType="number-pad" maxLength={4}
        autoComplete="off" value={pin} editable={!busy} onChangeText={setPin} />
      <Action label={busy ? 'Sending…' : 'Send ' + money(amount)} disabled={busy || !/^\d{4}$/.test(pin)} onPress={send} />
      <Action label="Edit details" secondary disabled={busy} onPress={() => { setPin(''); setReview(false); }} />
    </View>
  );

  return (
    <View style={ui.card}>
      <Choice label="From GLB Pay" items={accounts} value={source} onChange={setSource} />
      <Field label="Account holder name" value={name} maxLength={80} onChangeText={setName} />
      <Field label="Account number" keyboardType="number-pad" maxLength={24} value={number}
        onChangeText={value => { setNumber(value); setConfirm(''); }} />
      <Field label="Re-enter account number" keyboardType="number-pad" maxLength={24} value={confirm} onChangeText={setConfirm} />
      {!!confirm && number !== confirm && <Text style={ui.note}>Account numbers do not match.</Text>}
      {!!number && !/^\d{6,24}$/.test(number) && <Text style={ui.note}>Use 6–24 digits.</Text>}
      <Field label="IFSC code" value={ifsc} maxLength={11} autoCapitalize="characters"
        onChangeText={value => {
          const code = value.toUpperCase().trim();
          if (code !== ifsc) { setBank(null); setError(''); setIfsc(code); }
        }} />
      {bank && <Text style={ui.label}>{bank.BANK} · {bank.BRANCH}</Text>}
      {validIfsc && !bank && !error && <Text style={ui.note}>Checking branch…</Text>}
      {!!error && <Action secondary label={error + ' Retry'} onPress={() => { setError(''); retry(n => n + 1); }} />}
      <Field label="Amount (₹1 to ₹2,00,000)" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
      <Field label="Remark (optional)" value={note} onChangeText={setNote} maxLength={120} />
      <Action label="Review transfer" disabled={!name.trim() || !/^\d{6,24}$/.test(number) ||
        number !== confirm || !bank || !validAmount(amount)} onPress={() => setReview(true)} />
    </View>
  );
}

export default function OtherBank() {
  return <Resource load={loadSources}>{sources => <Form sources={sources} />}</Resource>;
}
