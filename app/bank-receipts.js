import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Action, ServicePage, ui } from '../components/ServicePage';
import { bankApi } from '../services/bankTransfer';
import { money } from '../services/history';
import { colors } from '../constants/theme';

function isInitiated(row) {
  return row?.status === 'approved' || row?.status === 'bankReview';
}

function status(row) {
  if (row.status === 'rejected') return 'Transfer declined · No debit';
  if (isInitiated(row)) return 'Transfer Initiated';
  return 'Processing';
}

function Details({ row }) {
  return (
    <View style={ui.card}>
      <View style={ui.stack}>
        <Text style={ui.note}>To</Text>
        <Text style={styles.name}>{row.bank.beneficiary}</Text>
        <Text selectable style={ui.label}>{row.to}</Text>
        <Text style={ui.note}>{row.bank.name} · {row.bank.branch}</Text>
        <Text style={ui.note}>IFSC {row.bank.ifsc}</Text>
      </View>
      <View style={styles.divider} />
      <View style={ui.stack}>
        <Text style={ui.note}>From</Text>
        <Text style={ui.label}>GLB Pay •••• {String(row.account).slice(-4)}</Text>
        {!!row.bank.note && <Text style={ui.note}>Remark · {row.bank.note}</Text>}
      </View>
      <View style={styles.divider} />
      <View style={ui.stack}>
        <Text style={ui.note}>GLB reference</Text>
        <Text selectable style={ui.label}>{row._id}</Text>
      </View>
    </View>
  );
}

function TransferPage({ row, done, back }) {
  const scale = useRef(new Animated.Value(0.7)).current;
  useEffect(() => {
    const animation = Animated.spring(scale, { toValue: 1, friction: 7, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [scale]);
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView style={ui.grow} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.bar}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={back} hitSlop={10}>
              <Ionicons name="arrow-back" color="white" size={24} />
            </TouchableOpacity>
            <Text style={styles.brand}>GLB Pay</Text>
            <View style={{ width: 24 }} />
          </View>
          <Animated.View style={[styles.halo, { transform: [{ scale }] }]}>
            <View style={styles.tick}>
              <Ionicons name="paper-plane-outline" size={48} color={colors.success} />
            </View>
          </Animated.View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>{status(row)}</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={styles.amount}>{money(row.paise / 100)}</Text>
          <Text style={styles.date}>{new Date(row.createdAt).toLocaleString('en-IN')}</Text>
        </View>
        <View style={styles.sheet}>
          <Details row={row} />
          <TouchableOpacity accessibilityRole="button" onPress={done} style={styles.done}>
            <Text style={ui.buttonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.success },
  content: { flexGrow: 1, backgroundColor: '#F1F8F5' },
  hero: { backgroundColor: colors.success, alignItems: 'center', paddingHorizontal: 20, paddingBottom: 48 },
  bar: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  brand: { color: 'white', fontWeight: '700', fontSize: 17 },
  halo: { padding: 10, backgroundColor: colors.glass, borderRadius: 50, marginBottom: 14 },
  tick: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  heading: { color: 'white', fontSize: 22, fontWeight: '600', textAlign: 'center' },
  amount: { color: 'white', fontSize: 38, fontWeight: '800', marginVertical: 6 },
  date: { color: colors.mint, fontSize: 14 },
  sheet: { width: '100%', alignSelf: 'center', maxWidth: 560, marginTop: -26, paddingHorizontal: 16, paddingBottom: 24, gap: 18 },
  name: { color: colors.ink, fontWeight: '700', fontSize: 18 },
  divider: { borderTopWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
  done: { backgroundColor: colors.success, alignItems: 'center', borderRadius: 14, padding: 16 },
});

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
  const done = () => router.dismissTo('/money');
  if (isInitiated(receipt)) {
    return <TransferPage row={receipt} done={done} back={() => router.canGoBack() ? router.back() : done()} />;
  }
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
        {receipt && <>
          <View style={[ui.card, { alignItems: 'center' }]}>
            <Ionicons name="business-outline" color={colors.primary} size={38} />
            <Text style={ui.price}>{money(receipt.paise / 100)}</Text>
            <Text accessibilityLiveRegion="polite" style={ui.label}>{status(receipt)}</Text>
            <Text style={ui.note}>{new Date(receipt.createdAt).toLocaleString('en-IN')}</Text>
          </View>
          <Details row={receipt} />
        </>}
        <Action label="Done" onPress={done} />
      </> : rows?.map(row => (
        <TouchableOpacity key={row._id} accessibilityRole="button" style={ui.card}
          onPress={() => router.push({ pathname: '/bank-receipts', params: { id: row._id } })}>
          <View style={ui.row}>
            <Text style={[ui.label, ui.grow]}>{row.bank.beneficiary}</Text>
            <Text style={ui.label}>{money(row.paise / 100)}</Text>
          </View>
          <Text style={ui.note}>{row.bank.name} •••• {row.to.slice(-4)} · {new Date(row.createdAt).toLocaleString('en-IN')}</Text>
          <Text style={[ui.label, isInitiated(row) && { color: colors.success }]}>{status(row)}</Text>
        </TouchableOpacity>
      ))}
    </ServicePage>
  );
}
