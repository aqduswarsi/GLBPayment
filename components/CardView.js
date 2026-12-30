import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Pattern, Rect, Stop, Use } from 'react-native-svg';

function SilverFace() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 640 404">
      <Defs>
        <LinearGradient id="metal" x1="0%" y1="75%" x2="100%" y2="25%">
          <Stop offset="0" stopColor="#c5c3be" />
          <Stop offset=".31" stopColor="#f0efeb" />
          <Stop offset=".7" stopColor="#c8c7c2" />
          <Stop offset="1" stopColor="#a4a5a2" />
        </LinearGradient>
        <LinearGradient id="chip" x1="0%" y1="0%" x2="95%" y2="100%">
          <Stop offset="0" stopColor="#999" />
          <Stop offset=".32" stopColor="#fff" />
          <Stop offset=".75" stopColor="#b7b9bd" />
          <Stop offset="1" stopColor="#f7f7f7" />
        </LinearGradient>
        <Pattern id="grain" width="147" height="13" patternUnits="userSpaceOnUse">
          <Path d="M0 1H74M90 1H147M24 5H123M5 10H90M111 12H145" stroke="#fff" strokeOpacity=".19" />
          <Path d="M14 3H110M0 7H52M81 8H147M40 12H96" stroke="#374250" strokeOpacity=".08" />
        </Pattern>
        <G id="leaf">
          <Path d="M0 0Q32 -86 156 -107Q144 -13 0 0" fill="#1d95d5" />
          <Path d="M0 0L54 -66L81 -19Z" fill="#07569c" />
          <Path d="M54 -66L111 -87L81 -19Z" fill="#79d1f6" />
          <Path d="M81 -19L156 -107Q144 -13 0 0Z" fill="#c8efff" opacity=".8" />
        </G>
      </Defs>
      <Rect width="640" height="404" fill="url(#metal)" />
      <Rect width="640" height="404" fill="url(#grain)" />
      <Use href="#leaf" transform="translate(390 82) scale(1.45)" />
      <Use href="#leaf" transform="translate(538 150) rotate(-20) scale(1.3)" />
      <Use href="#leaf" transform="translate(489 321) scale(.48)" />
      <Use href="#leaf" transform="translate(540 334) rotate(-18) scale(.45)" />
      <G transform="translate(76 57) scale(.36)">
        <Path d="M0 0Q-15 -89 79 -131Q89 -62 0 0M12 10Q44 -59 112 -62Q93 8 12 10" fill="#024887" />
      </G>
      <G transform="translate(64 144)" stroke="#343737" strokeWidth="2.5" fill="none">
        <Rect width="85" height="73" rx="10" fill="url(#chip)" />
        <Path d="M27 0Q34 10 27 18Q34 28 27 37Q34 46 27 55Q34 65 27 73M0 18H27M0 37H27M0 55H27M85 18H59Q52 27 59 37Q52 46 59 55Q52 65 59 73M59 37H85M59 55H85" />
      </G>
      <G fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="5">
        {[0, 1, 2, 3].map(i => (
          <Path key={i} d={`M${174+10*i} ${173-6*i}q${6+3*i} ${8+6*i} 0 ${16+12*i}`} />
        ))}
      </G>
      <G opacity=".87">
        <Circle cx="539" cy="207" r="30" fill="url(#chip)" stroke="#91c5c2" strokeWidth="3" />
        <Path d="M510 207H568M515 192H563M515 222H563M539 178V236M539 178Q507 207 539 236Q571 207 539 178" stroke="#788f9d" strokeWidth="2" fill="none" />
      </G>
    </Svg>
  );
}

export default function CardView({ card, number = card.number }) {
  const blocked = card.status === 'Blocked';
  const digits = !blocked && /^\d{16}$/.test(number)
    ? number.match(/.{4}/g) : ['••••', '••••', '••••', card.last4];
  return (
    <View style={s.card}>
      <SilverFace />
      <Text style={s.brand} allowFontScaling={false}>GLB</Text>
      <Text style={s.bank} allowFontScaling={false}>BANK</Text>
      <Text style={s.debit} allowFontScaling={false}>debit</Text>
      <View style={s.digits} accessible accessibilityLabel={digits.join(' ')}>
        {digits.map((group, index) => (
          <Text key={index} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}
            style={[s.emboss, s.group]}>{group}</Text>
        ))}
      </View>
      <View style={s.valid}>
        <Text style={s.caption} allowFontScaling={false}>VALID THRU</Text>
        <Text style={s.emboss} allowFontScaling={false}>{card.expiry}</Text>
      </View>
      <Text style={[s.emboss, s.holder]} numberOfLines={1} adjustsFontSizeToFit>{card.holder}</Text>
      <Text style={s.virtual} allowFontScaling={false}>VIRTUAL</Text>
      {blocked && <View style={s.cover}><Text style={s.blocked}>Blocked</Text></View>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { width: '100%', aspectRatio: 640 / 404, borderRadius: 16, overflow: 'hidden', backgroundColor: '#cccac6' },
  brand: { position: 'absolute', left: '8%', top: '11%', fontSize: 32, fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#054788' },
  bank: { position: 'absolute', left: '15%', top: '28%', fontSize: 11, letterSpacing: 2, fontWeight: '800', color: '#535e70' },
  debit: { position: 'absolute', top: '38%', left: '36%', color: 'white', fontSize: 19, fontWeight: '900' },
  digits: { position: 'absolute', top: '56%', left: '6%', right: '6%', height: '14%',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  emboss: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: '#06457f', fontWeight: '700',
    fontSize: 16, letterSpacing: 1, textShadowColor: '#ffffff', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 1 },
  group: { width: '22%', textAlign: 'center', fontSize: 28, letterSpacing: 1.5 },
  valid: { position: 'absolute', top: '71%', left: '25%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  caption: { fontSize: 9, color: '#104277', fontWeight: '800' },
  holder: { position: 'absolute', left: '8%', right: '28%', top: '83%', textTransform: 'uppercase' },
  virtual: { position: 'absolute', right: '6%', top: '85%', fontSize: 11, letterSpacing: 1, color: '#06457f', fontWeight: '900' },
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: '#152746aa', alignItems: 'center', justifyContent: 'center' },
  blocked: { backgroundColor: 'white', color: '#ab2540', padding: 10, borderRadius: 10, fontWeight: '800' },
});
