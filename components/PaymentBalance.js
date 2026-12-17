import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Text, TouchableOpacity } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { paymentBalance } from '../utils/balance';
import PinModal from './PinModal';
import { colors } from '../constants/theme';

export default function PaymentBalance({ accountNumber, amount, onLimit }) {
  usePreventScreenCapture('payment-balance');
  const [pin, setPin] = useState('');
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [balance, setBalance] = useState(null);
  const preview = balance && paymentBalance(balance, amount);
  useEffect(() => {
    onLimit(preview?.available ?? null);
    return () => onLimit(null);
  }, [preview?.available, onLimit]);
  const pending = useRef(null);

  function close() {
    setOpen(false);
    setPin('');
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        pending.current?.abort();
        close();
        setBalance(null);
      }
    });
    return () => {
      pending.current?.abort();
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!open && balance === null) return;
    const timer = setTimeout(() => {
      close();
      setBalance(null);
    }, 30000);
    return () => clearTimeout(timer);
  }, [open, balance]);

  async function check() {
    if (pin.length !== 4) return Alert.alert('Enter your four-digit UPI PIN.');
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    close();
    setChecking(true);
    try {
      const token = await SecureStore.getItemAsync('user_token');
      const response = await fetch('https://glbpay-master.onrender.com/api/app/account-balance', {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountNumber, upiPin: pin }),
      });
      const { data, msg } = await response.json();
      if (controller.signal.aborted) return;
      if (response.ok && data?.saving_number === accountNumber && Object.prototype.hasOwnProperty.call(data, "balance")) {
        setBalance({ balance: data.balance, minimum: data.minimum, held: data.held });
      } else {
        Alert.alert('Balance unavailable', response.ok ? 'Please try again.' : msg);
      }
    } catch {
      if (!controller.signal.aborted) Alert.alert('Balance unavailable');
    } finally {
      pending.current = null;
      setChecking(false);
    }
  }

  return (
    <>
      <TouchableOpacity disabled={checking} onPress={() => balance === null ? setOpen(true) : setBalance(null)}>
        <Text style={{ color: colors.primary, fontWeight: '700', textAlign: 'center', paddingVertical: 12 }}>
          {checking ? 'Checking balance…' : balance === null ? 'View initial balance with UPI PIN'
            : 'Initial balance ₹' + preview.total.toFixed(2) + '  ·  Hide'}
        </Text>
      </TouchableOpacity>
      {preview && (
        <Text style={{ color: colors.deep, textAlign: 'center', fontWeight: '600' }}>
          Available balance ₹{preview.available.toFixed(2)}
        </Text>
      )}
      {preview && amount !== null && (
        <Text style={{ color: colors.deep, textAlign: 'center', fontWeight: '600' }}>
          {preview.insufficient ? 'Insufficient balance' :
            'Estimated balance after payment ₹' + preview.remaining.toFixed(2)}
        </Text>
      )}
      <PinModal visible={open} lastFour={String(accountNumber).slice(-4)}
        entered={pin.length} pinLength={4} onClose={close}
        onDigit={digit => setPin(value => (value + digit).slice(0, 4))}
        onBackspace={() => setPin(value => value.slice(0, -1))} onSubmit={check} />
    </>
  );
}
