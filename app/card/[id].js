import React, { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { Ionicons } from '@expo/vector-icons';
import CardView from '../../components/CardView';
import PinModal from '../../components/PinModal';
import { colors as c, radius, spacing, fontSizes } from '../../constants/theme';
import { sampleCode } from '../../data/cards';
import { getCardDetails, revealCard } from '../../services/api';

const comingSoon = () => Alert.alert('Coming soon');
const controls = [
  ['online', 'Online payments'],
  ['international', 'International usage'],
  ['contactless', 'Contactless'],
  ['atm', 'ATM withdrawal'],
];

function Row({ label, value, icon, onPress, danger, children }) {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container style={s.row} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}>
      {icon && <Ionicons name={icon} size={21} color={danger ? c.danger : c.primary} />}
      <Text style={[s.label, danger && { color: c.danger }]}>{label}</Text>
      {value && <Text style={s.value}>{value}</Text>}
      {children}
      {onPress && <Ionicons name="chevron-forward" size={18} color={c.hint} />}
    </Container>
  );
}

export default function CardDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const card = getCardDetails(id);
  const [protectedScreen, setProtectedScreen] = useState(false);
  const [number, setNumber] = useState(null);
  const [prompt, setPrompt] = useState(false);
  const [pin, setPin] = useState('');

  const clear = useCallback(() => {
    setNumber(null);
    setPrompt(false);
    setPin('');
  }, []);

  useFocusEffect(useCallback(() => {
    const key = 'card-' + id;
    let focused = true;
    ScreenCapture.preventScreenCaptureAsync(key).then(() => {
      if (focused) setProtectedScreen(true);
    }).catch(() => {
      if (focused) Alert.alert('Card locked', 'Screen protection is unavailable.');
    });
    const change = AppState.addEventListener('change', state => {
      if (state !== 'active') clear();
    });
    // Android dialogs can blur the activity while the keypad is open.
    const blur = AppState.addEventListener('blur', () => setNumber(null));
    return () => {
      focused = false;
      change.remove();
      blur.remove();
      clear();
      setProtectedScreen(false);
      ScreenCapture.allowScreenCaptureAsync(key).catch(() => {});
    };
  }, [id, clear]));

  useEffect(() => {
    if (!number && !prompt) return;
    const timeout = setTimeout(clear, 30000);
    return () => clearTimeout(timeout);
  }, [number, prompt, clear]);

  function submit() {
    const result = revealCard(id, pin);
    setPin('');
    if (!result) {
      Alert.alert('Incorrect sample PIN', 'Use the sample PIN shown on the keypad screen.');
      return;
    }
    setPrompt(false);
    setNumber(result);
  }

  const blocked = card?.status === 'Blocked';
  return (
    <SafeAreaView style={s.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={s.header}>
        <TouchableOpacity accessibilityLabel="Back" accessibilityRole="button" hitSlop={12}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/money')}>
          <Ionicons name="arrow-back" size={24} color={c.deep} />
        </TouchableOpacity>
        <Text style={s.title}>Card details</Text>
        <Text style={s.sample}>Sample data</Text>
      </View>
      {!card ? <Text style={s.message}>Open a card from Money to view its details.</Text> : (
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          <CardView card={card} number={number} />
          <TouchableOpacity accessibilityRole="button" disabled={blocked || !protectedScreen}
            style={[s.button, (blocked || !protectedScreen) && { backgroundColor: c.disabled }]}
            onPress={() => number ? clear() : setPrompt(true)}>
            <Ionicons name={number ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.white} />
            <Text style={s.buttonText}>{number ? 'Hide card number' : 'Show card number'}</Text>
          </TouchableOpacity>
          <Text style={s.message}>
            {blocked ? 'Number hidden while this card is blocked.'
              : number ? 'Card number hides automatically after 30 seconds.'
              : 'Demo only. Use the sample PIN, never your real UPI PIN.'}
          </Text>

          <Text style={s.heading}>Card information</Text>
          <View style={s.panel}>
            <Row label="Card holder" value={card.holder} />
            <Row label="Linked account" value={'•••• ' + card.accountLast4} />
            <Row label="Card type" value={card.type} />
            <Row label="Status">
              <Text style={[s.status, blocked && { backgroundColor: c.blush, color: c.danger }]}>
                {card.status}
              </Text>
            </Row>
            <Row label="Issue date" value={card.issued} />
            <Row label="Expiry" value={card.expiry} />
          </View>

          <Text style={s.heading}>Daily limits</Text>
          <View style={s.panel}>
            <Row label="ATM withdrawal" value={card.limits.atm} onPress={comingSoon} />
            <Row label="POS / online" value={card.limits.online} onPress={comingSoon} />
          </View>

          <Text style={s.heading}>Card controls</Text>
          <View style={s.panel}>
            {controls.map(([key, label]) => (
              <Row key={key} label={label}>
                <Switch accessibilityLabel={label} value={card.controls[key]} onValueChange={comingSoon}
                  trackColor={{ false: c.stroke, true: c.violet }} thumbColor={c.white} />
              </Row>
            ))}
          </View>

          <Text style={s.heading}>Manage card</Text>
          <View style={s.panel}>
            <Row icon="snow-outline" label={blocked ? 'Unfreeze card' : 'Freeze card'} onPress={comingSoon} />
            <Row icon="keypad-outline" label="Set / Change card PIN" onPress={comingSoon} />
            <Row icon="alert-circle-outline" label="Report lost or stolen" danger onPress={comingSoon} />
            <Row icon="download-outline" label="Download statement" onPress={comingSoon} />
          </View>
          <PinModal visible={prompt} lastFour={card.accountLast4} demoCode={sampleCode}
            pinLength={sampleCode.length} entered={pin.length} onClose={clear}
            onDigit={digit => setPin(current => (current + digit).slice(0, sampleCode.length))}
            onBackspace={() => setPin(current => current.slice(0, -1))}
            onSubmit={submit} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.paper },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: spacing.lg },
  title: { flex: 1, fontWeight: '800', fontSize: fontSizes.heading, color: c.deep },
  sample: { color: c.orange, backgroundColor: c.peach, borderRadius: radius.pill,
    paddingHorizontal: 12, paddingVertical: 6, fontSize: 12, fontWeight: '700' },
  content: { width: '100%', maxWidth: 484, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingBottom: 32 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 14, padding: 14, backgroundColor: c.primary, borderRadius: radius.md },
  buttonText: { color: c.white, fontWeight: '700', fontSize: 15 },
  message: { textAlign: 'center', fontSize: 13, color: c.muted, marginTop: 10 },
  heading: { fontSize: 17, fontWeight: '800', color: c.deep, marginTop: 24, marginBottom: 10 },
  panel: { backgroundColor: c.white, borderRadius: radius.lg, borderWidth: 1, borderColor: c.line,
    paddingHorizontal: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 52,
    paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  label: { flex: 1, fontSize: 14, color: c.muted },
  value: { maxWidth: '56%', textAlign: 'right', color: c.ink, fontWeight: '600' },
  status: { color: c.success, backgroundColor: c.mint, fontWeight: '700',
    borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
});
