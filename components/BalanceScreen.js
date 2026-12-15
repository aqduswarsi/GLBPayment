// components/BalanceScreen.js
import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
  Animated,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

// Apni ad image lagani ho to: const AD_IMAGE = require('../assets/ad1.png');
const AD_IMAGE = null;

const SHORTCUTS = [
  { icon: "flash", label: "Bijli Bill" },
  { icon: "phone-portrait", label: "Recharge" },
  { icon: "water", label: "Water Bill" },
  { icon: "gift", label: "Rewards" },
];

export default function BalanceScreen({ visible, balance, lastFour, onClose }) {
  const scale = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();

  // Tick ka bada-chhota animation
  useEffect(() => {
    if (!visible) return;
    const step = (toValue) =>
      Animated.timing(scale, {
        toValue,
        duration: 600,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const pulse = Animated.loop(Animated.sequence([step(1.2), step(1)]));
    pulse.start();
    return () => {
      pulse.stop();
      scale.setValue(1);
    };
  }, [visible, scale]);

  const amount = Number(balance || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <StatusBar barStyle="dark-content" backgroundColor="#FFF" translucent />

        <ScrollView contentContainerStyle={styles.content}>
          <Animated.View style={[styles.tick, { transform: [{ scale }] }]}>
            <Ionicons name="checkmark" size={40} color="#FFF" />
          </Animated.View>
          <Text style={styles.success}>Balance check successful</Text>

          <View style={styles.bankRow}>
            <Image source={require("../assets/icon.png")} style={styles.logo} />
            <Text style={styles.bank}>GLB Payment - {lastFour}</Text>
          </View>
          <Text style={styles.label}>Available Balance</Text>
          <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
            ₹{amount}
          </Text>

          <View style={styles.divider} />
          <Text style={styles.focus}>BRAND IN FOCUS</Text>
          <View style={styles.shortcutRow}>
            {SHORTCUTS.map((item) => (
              <View key={item.label} style={styles.shortcut}>
                <View style={styles.shortcutIcon}>
                  <Ionicons name={item.icon} size={28} color="#FFF" />
                </View>
                <Text style={styles.shortcutLabel}>{item.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.ad}>
            {AD_IMAGE ? (
              <Image source={AD_IMAGE} style={styles.adImage} />
            ) : (
              <View style={styles.adBody}>
                <Ionicons name="wallet" size={72} color="#FACC15" />
                <Text style={styles.adTitle}>GLB Pay Rewards</Text>
                <Text style={styles.adText}>Har payment ko banaiye aasaan</Text>
              </View>
            )}
            <Text style={styles.adTag}>Ad</Text>
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.done} onPress={onClose}>
          <Text style={styles.doneText}>DONE</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  content: { alignItems: "center", paddingTop: 36, paddingHorizontal: 16 },
  tick: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#15803D",
    alignItems: "center",
    justifyContent: "center",
  },
  success: { fontSize: 22, fontWeight: "700", color: "#111", marginTop: 24 },
  bankRow: { flexDirection: "row", alignItems: "center", marginTop: 28 },
  logo: { width: 26, height: 26, borderRadius: 13, marginRight: 10 },
  bank: { fontSize: 17, color: "#222" },
  label: { fontSize: 14, color: "#777", marginTop: 20 },
  amount: { fontSize: 42, color: "#111", marginTop: 6 },
  divider: {
    alignSelf: "stretch",
    height: 1,
    backgroundColor: "#E5E7EB",
    marginTop: 24,
  },
  focus: { fontSize: 13, letterSpacing: 2, color: "#999", marginTop: 24 },
  shortcutRow: { flexDirection: "row", alignSelf: "stretch", marginTop: 24 },
  shortcut: { flex: 1, alignItems: "center" },
  shortcutIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#1C3383",
    alignItems: "center",
    justifyContent: "center",
  },
  shortcutLabel: { fontSize: 13, color: "#666", marginTop: 8 },
  ad: {
    alignSelf: "stretch",
    height: 300,
    marginTop: 28,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
    backgroundColor: "#0F172A",
  },
  adImage: { width: "100%", height: "100%", resizeMode: "cover" },
  adBody: { flex: 1, alignItems: "center", justifyContent: "center" },
  adTitle: { fontSize: 26, fontWeight: "800", color: "#FACC15", marginTop: 16 },
  adText: { fontSize: 15, color: "#E2E8F0", marginTop: 6 },
  adTag: {
    position: "absolute",
    top: 10,
    left: 10,
    fontSize: 11,
    color: "#111",
    backgroundColor: "#FFF",
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  done: {
    paddingVertical: 18,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  doneText: { fontSize: 17, fontWeight: "700", color: "#1C3383" },
});
