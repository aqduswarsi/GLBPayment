import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Action, ServicePage, ui } from '../components/ServicePage';
import { bankApi } from '../services/bankTransfer';
import { money } from '../services/history';
import { colors } from '../constants/theme';

function status(row) {
  if (row.status === 'approved') return 'Transfer Successful';
  if (row.status === 'rejected') return 'Transfer declined · No debit';
  return 'Amount on hold · No debit yet';
}

function Receipt({ row }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: 350, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [progress]);
  const paid = row.status === 'approved';
  return (
    <Animated.View style={[ui.card, { opacity: progress, transform: [
      { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
    ] }]}>
      <View style={[ui.stack, { alignItems: 'center', paddingVertical: 12 }]}>
        <Ionicons name={paid ? 'checkmark-circle' : 'business-outline'} color={paid ? '#087957' : colors.primary} size={44} />
        <Text style={ui.price}>{money(row.paise / 100)}</Text>
        <Text accessibilityLiveRegion="polite" style={ui.label}>{status(row)}</Text>
      </View>
      <View style={{ borderTopWidth: 1, borderColor: colors.line, borderStyle: 'dashed' }} />
      <View style={ui.stack}>
        <Text style={ui.note}>To</Text>
        <Text style={ui.label}>{row.bank.beneficiary}</Text>
        <Text selectable style={ui.label}>{row.to}</Text>
        <Text style={ui.note}>{row.bank.name} · {row.bank.branch}</Text>
        <Text style={ui.note}>IFSC {row.bank.ifsc}</Text>
      </View>
      <View style={ui.stack}>
        <Text style={ui.note}>From</Text>
        <Text style={ui.label}>GLB Pay •••• {String(row.account).slice(-4)}</Text>
        {!!row.bank.note && <Text style={ui.note}>Remark · {row.bank.note}</Text>}
      </View>
      <View style={ui.stack}>
        <Text style={ui.note}>{new Date(row.createdAt).toLocaleString('en-IN')}</Text>
        {!!row.decidedAt && <Text style={ui.note}>Updated · {new Date(row.decidedAt).toLocaleString('en-IN')}</Text>}
        <Text selectable style={ui.note}>GLB reference · {row._id}</Text>
      </View>
    </Animated.View>
  );
}

export default function BankReceipts() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [version, refresh] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    let timer;
    async function load() {
      try {
        const result = await bankApi('bank-receipts' + (id ? '?id=' + encodeURIComponent(id) : ''));
        if (!active) return;
        const items = result.data.filter(row => !id || row._id === id);
        setRows(items);
        setError(false);
        if (items.some(row => row.status === 'bankReview')) timer = setTimeout(load, 6000);
      } catch {
        if (active) setError(true);
      }
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [id, version]));

  const receipt = rows?.find(row => row._id === id);
  return (
    <ServicePage title={id ? 'Bank Transfer Receipt' : 'Other bank receipts'}>
      {!rows && !error && <ActivityIndicator color={colors.primary} />}
      {(error || rows?.length === 0) && <View style={ui.card}>
        <Text style={ui.label}>{error ? 'Could not refresh bank details.' : id ?
          'Transfer not confirmed. Check the reference before sending again.' : 'No bank transfers yet.'}</Text>
        {!!id && <Text selectable style={ui.note}>GLB reference · {id}</Text>}
        <Action secondary label="Refresh" onPress={() => refresh(v => v + 1)} />
      </View>}
      {id ? <>
        {receipt && <Receipt key={receipt._id} row={receipt} />}
        <Action label="Done" onPress={() => router.dismissTo('/money')} />
      </> : rows?.map(row => (
        <TouchableOpacity key={row._id} accessibilityRole="button" style={ui.card}
          onPress={() => router.push({ pathname: '/bank-receipts', params: { id: row._id } })}>
          <View style={ui.row}>
            <Text style={[ui.label, ui.grow]}>{row.bank.beneficiary}</Text>
            <Text style={ui.label}>{money(row.paise / 100)}</Text>
          </View>
          <Text style={ui.note}>{row.bank.name} •••• {row.to.slice(-4)} · {new Date(row.createdAt).toLocaleString('en-IN')}</Text>
          <Text style={ui.label}>{status(row)}</Text>
        </TouchableOpacity>
      ))}
    </ServicePage>
  );
}
