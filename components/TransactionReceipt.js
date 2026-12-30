import React, { useRef, useState } from 'react';
import { Alert, Image, Modal, Platform, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import { colors as c, radius, spacing } from '../constants/theme';
import { receiptDetails, repeatRoute } from '../services/history';

function Button({ icon, label, onPress, primary, disabled }) {
  const color = primary ? c.white : c.primary;
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={[s.button, primary && s.primary, disabled && { opacity: 0.5 }]}>
      <Ionicons name={icon} size={19} color={color} />
      <Text style={[s.bold, { color, flexShrink: 1 }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Detail({ label, value, copy }) {
  const [copied, setCopied] = useState(false);
  async function copyValue() {
    try {
      await Clipboard.setStringAsync(value);
      setCopied(true);
    } catch {
      Alert.alert('Could not copy', 'Select the transaction ID to copy it.');
    }
  }
  return (
    <View style={s.row}>
      <View style={s.flex}>
        <Text style={s.label}>{label}</Text>
        <Text selectable style={s.value}>{value}</Text>
      </View>
      {copy && <TouchableOpacity onPress={copyValue} hitSlop={12} accessibilityLabel="Copy transaction ID" accessibilityRole="button">
        <Ionicons name={copied ? 'checkmark-circle' : 'copy-outline'} size={21} color={copied ? c.success : c.primary} />
      </TouchableOpacity>}
    </View>
  );
}

export default function TransactionReceipt({ item, onClose, onRepeat }) {
  const card = useRef(null);
  const [sharing, setSharing] = useState(false);
  const tx = receiptDetails(item);
  const route = repeatRoute(item);
  const tone = item.notSent ? c.orange : tx.credit ? c.success : c.primary;

  async function share(image) {
    if (sharing) return;
    setSharing(true);
    let uri;
    try {
      if (image && await Sharing.isAvailableAsync()) {
        uri = await captureRef(card, { format: 'png', result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share GLB Pay receipt' });
      } else {
        await Share.share({ title: 'GLB Pay receipt', message: tx.message });
      }
    } catch {
      Alert.alert('Could not share', image ? 'Try Share details to send a text receipt.' : 'Please try again.');
    } finally {
      // Android receivers can open the temporary URI after the chooser closes.
      if (uri && Platform.OS === 'ios') releaseCapture(uri);
      setSharing(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
        <View style={s.header}>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Back to history" accessibilityRole="button" hitSlop={12}>
            <Ionicons name="arrow-back" size={25} color={c.white} />
          </TouchableOpacity>
          <Text style={s.title}>Transaction details</Text>
          <TouchableOpacity disabled={sharing} onPress={() => share(true)} accessibilityRole="button" accessibilityLabel="Share receipt" hitSlop={12}>
            <Ionicons name="share-social-outline" size={23} color={c.white} />
          </TouchableOpacity>
        </View>
        <SafeAreaView style={s.body} edges={['bottom']}>
          <ScrollView contentContainerStyle={s.content}>
            <View style={s.card}>
              <View ref={card} collapsable={false} style={s.receipt}>
                <View style={s.brand}>
                  <Image source={require('../assets/icon.png')} style={s.logo} />
                  <Text style={s.bold}>GLB Pay</Text>
                </View>
                <View style={[s.badge, { backgroundColor: item.notSent ? c.peach : tx.credit ? c.mint : c.lilac }]}>
                  <Ionicons name={item.notSent ? 'alert' : tx.credit ? 'arrow-down' : 'arrow-up'} size={29} color={tone} />
                </View>
                <Text style={[s.bold, { color: tone }]}>{tx.status}</Text>
                <Text style={s.amount} adjustsFontSizeToFit numberOfLines={1}>{tx.amount}</Text>
                <Text style={s.label}>{tx.timestamp}</Text>
                <View style={s.rule} />
                {route && <Detail label={tx.credit ? 'From' : 'To'} value={tx.name} />}
                <Detail label={tx.credit ? 'Credited to' : 'Debited from'} value={tx.account} />
                <Detail label="Payment method" value={tx.method} />
                {!!tx.reference && <Detail label="Transaction ID" value={tx.reference} copy={!sharing} />}
                {!!tx.note && <Text style={s.note}>{tx.note}</Text>}
              </View>
            </View>
            {route && <View style={s.destination}>
              <Ionicons name={item.channel === 'bank' ? 'business-outline' : 'at-circle-outline'} color={c.primary} size={25} />
              <View style={s.flex}>
                <Text style={s.label}>{item.channel === 'bank' ? 'Other GLB account' : 'UPI ID'}</Text>
                <Text selectable style={s.value}>{item.channel === 'bank' ? '•••• ' + item.address.slice(-4) : item.address}</Text>
              </View>
            </View>}
            {route && <Button primary icon="repeat" label={tx.credit ? 'Send money back' : 'Send again'}
              onPress={() => onRepeat(route)} disabled={sharing} />}
            <View style={s.actions}>
              <Button icon="image-outline" label="Share receipt" onPress={() => share(true)} disabled={sharing} />
              <Button icon="chatbubble-outline" label="Share details" onPress={() => share(false)} disabled={sharing} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.deep },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: spacing.xl },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: c.white },
  body: { flex: 1, backgroundColor: c.paper, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  content: { padding: spacing.lg, gap: 14 },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: c.line, overflow: 'hidden' },
  receipt: { backgroundColor: c.white, padding: 20, alignItems: 'center', gap: 6 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 32, height: 32, borderRadius: 9 },
  badge: { alignItems: 'center', justifyContent: 'center', width: 52, height: 52, borderRadius: 26, marginVertical: 4 },
  bold: { color: c.deep, fontSize: 15, fontWeight: '700' },
  amount: { fontSize: 36, fontWeight: '800', color: c.ink },
  rule: { alignSelf: 'stretch', borderTopWidth: 1, borderColor: c.stroke, borderStyle: 'dashed', marginVertical: 9 },
  row: { flexDirection: 'row', alignSelf: 'stretch', alignItems: 'center', gap: 10, paddingVertical: 4 },
  flex: { flex: 1, gap: 3 },
  label: { fontSize: 13, color: c.muted },
  value: { fontSize: 15, color: c.ink, fontWeight: '600' },
  note: { fontSize: 12, lineHeight: 17, color: c.muted, alignSelf: 'stretch', marginTop: 5 },
  destination: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4 },
  actions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  button: { flexGrow: 1, flexBasis: 135, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center',
    minHeight: 49, padding: 10, borderRadius: radius.md, backgroundColor: c.lilac },
  primary: { backgroundColor: c.primary, flexBasis: 'auto' },
});
