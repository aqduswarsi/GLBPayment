import React, { useEffect, useRef } from 'react';
import {
  Animated, Easing, Modal, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import Svg, {
  Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop,
} from 'react-native-svg';
import { colors, fontSizes, radius, spacing } from '../constants/theme';

const processingBackground = '#0B1020';

// The SVG artwork stays static. Only transforms and opacity run on the UI thread.
function useCycle(duration) {
  const phase = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    phase.setValue(0);
    const loop = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }));
    loop.start();
    return () => loop.stop();
  }, [phase, duration]);
  return phase;
}

function Balloon() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 240 300">
      <Defs>
        <LinearGradient id="silk" x1="0%" y1="0%" x2="100%" y2="14%">
          <Stop stopColor="#56188F" />
          <Stop offset=".18" stopColor="#8B49D8" />
          <Stop offset=".44" stopColor="#AB72F5" />
          <Stop offset=".72" stopColor="#8140D0" />
          <Stop offset="1" stopColor={colors.primary} />
        </LinearGradient>
        <LinearGradient id="pearl" x1="0%" y1="0%" x2="100%" y2="10%">
          <Stop stopColor="#C9B0ED" />
          <Stop offset=".24" stopColor="#FAF7FF" />
          <Stop offset=".49" stopColor="#FFF" />
          <Stop offset=".84" stopColor="#EDE4FF" />
          <Stop offset="1" stopColor="#C3A2E6" />
        </LinearGradient>
        <RadialGradient id="volume" cx="34%" cy="23%" r="80%">
          <Stop stopColor="#FFF" stopOpacity=".37" />
          <Stop offset=".43" stopColor="#FFF" stopOpacity="0" />
          <Stop offset=".8" stopColor="#4D098A" stopOpacity=".13" />
          <Stop offset="1" stopColor="#33045D" stopOpacity=".55" />
        </RadialGradient>
        <LinearGradient id="gold" x1="10%" y1="0%" x2="80%" y2="100%">
          <Stop stopColor="#FFF4AC" />
          <Stop offset=".42" stopColor="#FFD450" />
          <Stop offset="1" stopColor="#F39210" />
        </LinearGradient>
        <LinearGradient id="wicker">
          <Stop stopColor="#A14319" />
          <Stop offset=".25" stopColor="#F4993F" />
          <Stop offset=".58" stopColor="#E38229" />
          <Stop offset="1" stopColor="#8A3215" />
        </LinearGradient>
      </Defs>

      <Path d="M79 173L96 256M161 173L144 256M99 184L107 251M141 184L133 251"
        stroke="#845035" strokeWidth="2.4" fill="none" />
      {/* Mirrored, curved fabric panels taper into the balloon neck. */}
      {[false, true].map(mirror => (
        <G key={String(mirror)} transform={mirror ? 'translate(240 0) scale(-1 1)' : undefined}>
          <Path fill="url(#silk)" d="M120 8C57 8 12 47 12 102C12 148 55 178 96 205L120 205Z" />
          <Path fill="url(#pearl)" d="M108 9C46 15 16 85 44 142Q56 167 101 205H120V9Z" />
          <Path fill="url(#silk)" d="M116 8C65 12 43 80 63 139Q73 170 106 205H120V8Z" />
          <Path fill="url(#pearl)" d="M118 8C78 12 72 88 85 145L111 205H121V8Z" />
        </G>
      ))}
      <Path fill="url(#silk)" d="M120 8C88 8 92 123 114 205H126C148 123 152 8 120 8Z" />
      <Path fill="url(#volume)" d="M120 8C57 8 12 47 12 102C12 148 55 178 96 205H144C185 178 228 148 228 102C228 47 183 8 120 8Z" />
      <Path d="M29 67Q43 36 75 24" fill="none" stroke="white" strokeOpacity=".42" strokeLinecap="round" strokeWidth="5" />
      <Path d="M92 200Q120 206 148 200L141 215Q120 221 99 215Z" fill={colors.primary} />
      <Path d="M95 204Q120 209 145 204" stroke="url(#gold)" strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* Gold coin nested behind the basket rim. The rupee is a vector glyph. */}
      <Circle cx="121" cy="244" r="26" fill="#B65E0D" />
      <Circle cx="120" cy="241" r="25" fill="url(#gold)" stroke="#FFC238" strokeWidth="2" />
      <Circle cx="120" cy="241" r="20.5" fill="none" stroke="#FFF2A2" strokeWidth="2" />
      <Path d="M111 229H130M111 235H129M115 229C128 229 128 242 113 242L124 253"
        fill="none" stroke="#A4580B" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M91 256H149L145 283Q144 290 137 290H103Q96 290 95 283Z" fill="url(#wicker)" />
      <Path d="M96 269H144M97 278H143M104 262L106 288M115 262L116 288M126 262L125 288M137 262L135 288"
        stroke="#7B3419" strokeOpacity=".35" strokeWidth="2" fill="none" />
      <Rect x="87" y="254" width="66" height="10" rx="5" fill="url(#wicker)" />
      <Path d="M92 256H148" stroke="#FFD284" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

function Cloud({ size, left, phase, offset, distance, id }) {
  // Wrap while fully transparent, including clouds already in flight on mount.
  const wrap = 1 - offset;
  const travel = phase.interpolate({
    inputRange: [0, wrap - .001, wrap, 1],
    outputRange: [offset * distance, distance, 0, offset * distance],
  });
  // Fade against the clock so even a frame inside the reset stays invisible.
  const opacity = phase.interpolate({
    inputRange: [0, wrap - .13, wrap - .001, wrap, wrap + .13, 1],
    outputRange: [1, 1, 0, 0, 1, 1],
  });
  return (
    <Animated.View style={{ position: 'absolute', left, top: -size * .25, width: size, height: size * .5,
      opacity, transform: [{ translateY: travel }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 120 60">
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop stopColor="#FFF" />
            <Stop offset=".52" stopColor="#F7F4FF" />
            <Stop offset="1" stopColor="#E0D6F8" />
          </LinearGradient>
        </Defs>
        <Path d="M22 53C-1 53 -2 22 24 22C32 -3 68 -4 77 20C90 12 103 23 102 31C120 31 121 53 103 53Z"
          fill={`url(#${id})`} stroke="#F0EBFA" />
      </Svg>
    </Animated.View>
  );
}

function Sparkle({ phase, left, top, size, reverse }) {
  const glow = phase.interpolate({
    inputRange: [0, .5, 1], outputRange: reverse ? [1, .2, 1] : [.2, 1, .2],
  });
  return (
    <Animated.View style={{ position: 'absolute', left, top, width: size, height: size,
      opacity: glow, transform: [{ scale: glow }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 20 20">
        <Path d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0" fill={colors.accent} />
      </Svg>
    </Animated.View>
  );
}

function Flight({ size }) {
  const slow = useCycle(11500);
  const fast = useCycle(7700);
  const float = useCycle(5800);
  const shimmer = useCycle(1900);
  const wave = (amplitude, cycles) => float.interpolate({
    inputRange: Array.from({ length: 33 }, (_, i) => i / 32),
    outputRange: Array.from({ length: 33 }, (_, i) => amplitude * Math.sin(i * Math.PI * cycles / 16)),
  });
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size * .9, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width="100%" height="100%" viewBox="0 0 360 324" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="sky">
            <Stop stopColor={colors.lilac} /><Stop offset="1" stopColor="#FFF" />
          </RadialGradient>
          <RadialGradient id="shade">
            <Stop stopColor={colors.primary} stopOpacity=".15" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="180" cy="150" rx="180" ry="150" fill="url(#sky)" />
        <Ellipse cx="180" cy="309" rx="59" ry="8" fill="url(#shade)" />
      </Svg>
      <Cloud id="west" size={size * .3} left="0%" phase={slow} offset={.26} distance={size * .9} />
      <Cloud id="east" size={size * .27} left="72%" phase={slow} offset={.73} distance={size * .9} />
      <Cloud id="far" size={size * .19} left="77%" phase={fast} offset={.15} distance={size * .9} />
      <Cloud id="near" size={size * .22} left="10%" phase={fast} offset={.66} distance={size * .9} />
      <Animated.View style={{ width: size * .58, height: size * .725,
        transform: [{ translateX: wave(size * .022, 1) }, { translateY: wave(-size * .027, 2) }] }}>
        <Balloon />
        <Sparkle phase={shimmer} left="21%" top="76%" size={size * .055} />
        <Sparkle phase={shimmer} left="27%" top="88%" size={size * .034} reverse />
        <Sparkle phase={shimmer} left="72%" top="70%" size={size * .038} />
        <Sparkle phase={shimmer} left="78%" top="82%" size={size * .061} reverse />
      </Animated.View>
    </View>
  );
}

export default function PaymentProcessing() {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width * .98, height * .5, 440);
  return (
    <Modal visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
      <StatusBar barStyle="light-content" backgroundColor={processingBackground} />
      <View style={[styles.screen, { paddingVertical: Math.min(88, Math.max(36, height * .095)) }]}>
        <ScrollView style={styles.panel} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Flight size={size} />
          <View style={styles.copy} accessibilityRole="progressbar" accessibilityLiveRegion="polite">
            <Text style={styles.title}>Processing your payment...</Text>
            <Text style={styles.subtitle}>Please wait while we securely process your transaction.</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: processingBackground },
  panel: { flex: 1, backgroundColor: colors.white, borderRadius: radius.xl, overflow: 'hidden' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl },
  copy: { paddingHorizontal: spacing.lg, alignItems: 'center', marginTop: spacing.xl },
  title: { fontSize: fontSizes.title, color: colors.deep, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: fontSizes.medium, color: colors.muted, lineHeight: 22, marginTop: spacing.sm,
    maxWidth: 285, textAlign: 'center' },
});
