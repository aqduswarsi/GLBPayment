import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors as c, radius } from '../constants/theme';

function Chip() {
  return (
    <Svg width={46} height={34} viewBox="0 0 46 34">
      <Rect x={1} y={1} width={44} height={32} rx={6} fill={c.accent} stroke={c.peach} />
      <Path d="M1 11H14L19 6H27L32 11H45M1 23H14L19 28H27L32 23H45M14 11V23M32 11V23M23 1V6M23 28V33M1 17H14M32 17H45"
        stroke={c.orange} fill="none" />
      <Rect x={17} y={10} width={12} height={14} rx={3} fill={c.peach} opacity={0.55} />
    </Svg>
  );
}

export default function CardView({ card, number }) {
  const blocked = card.status === 'Blocked';
  const digits = !blocked && /^\d{16}$/.test(number)
    ? number.match(/.{4}/g).join(' ')
    : '•••• •••• •••• ' + card.last4;

  return (
    <LinearGradient colors={[c.deep, c.primary, c.violet, c.orange]}
      locations={[0, 0.46, 0.76, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.65 }}
      style={s.card}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        {Array.from({ length: 16 }, (_, i) => (
          <Circle key={i} cx="99%" cy="4%" r={44 + i * 9}
            fill="none" stroke={c.glow} strokeWidth={i === 5 ? 9 : 1} />
        ))}
      </Svg>
      <View style={s.row}>
        <Text style={s.logo}>GLB <Text style={{ color: c.accent }}>Pay</Text></Text>
        <Text style={s.label}>DEBIT</Text>
      </View>
      <View style={s.chip}>
        <Chip />
        <MaterialCommunityIcons name="contactless-payment" size={26} color={c.white} />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={s.number}>{digits}</Text>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>CARD HOLDER</Text>
          <Text numberOfLines={1} style={s.value}>{card.holder}</Text>
        </View>
        <View>
          <Text style={s.label}>VALID THRU</Text>
          <Text style={s.value}>{card.expiry}</Text>
        </View>
        <Text style={s.badge}>DEBIT</Text>
      </View>
      {blocked && <View style={s.cover}><Text style={s.blocked}>Blocked</Text></View>}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  card: { width: '100%', aspectRatio: 85.6 / 54, borderRadius: radius.lg, overflow: 'hidden',
    padding: '5%', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  logo: { fontSize: 23, fontWeight: '900', fontStyle: 'italic', color: c.white },
  label: { color: c.frost, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  number: { fontFamily: 'monospace', fontSize: 23, letterSpacing: 1, color: c.white },
  value: { fontSize: 14, fontWeight: '700', color: c.white, textTransform: 'uppercase', marginTop: 3 },
  badge: { backgroundColor: c.peach, color: c.deep, paddingHorizontal: 8, paddingVertical: 5,
    borderRadius: 6, fontWeight: '900', fontStyle: 'italic', fontSize: 12 },
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: c.shade, alignItems: 'center', justifyContent: 'center' },
  blocked: { color: c.danger, backgroundColor: c.blush, borderRadius: radius.pill,
    paddingVertical: 7, paddingHorizontal: 16, fontWeight: '800' },
});
