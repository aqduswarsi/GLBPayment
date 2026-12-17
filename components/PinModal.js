import React from 'react';
import { Modal, Platform, SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function PinModal({
  visible, lastFour, pinLength, entered, onClose, onDigit, onBackspace, onSubmit, demoCode,
}) {
  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.pinScreen}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
        <View style={styles.pinHeader}>
          <View>
            <View style={styles.upiLogoRow}>
              <Text style={styles.upiLogoText}>UPI</Text>
              <Text style={styles.upiLogoArrow}>▶</Text>
            </View>
            <Text style={styles.upiLogoSub}>
              UNIFIED PAYMENTS INTERFACE
            </Text>
            <Text style={styles.pinBankName}>
              GLB Pay -{" "}
              {lastFour}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={30} color="#444" />
          </TouchableOpacity>
        </View>

        <View style={styles.balancePinBanner}>
          <View>
            <Text style={styles.balancePinTitle}>
              {demoCode ? 'Show sample card' : 'Check account balance'}
            </Text>
            <Text style={styles.balancePinSubtitle}>
              Account ••••
              {lastFour}
            </Text>
          </View>
          <View style={styles.balancePinIcon}>
            <Ionicons name="wallet-outline" size={20} color="#FFF" />
          </View>
        </View>

        <View style={styles.pinCenter}>
          <Text style={styles.enterPinTitle}>{demoCode ? 'Sample PIN ' + demoCode : 'Enter your PIN'}</Text>
          <View style={styles.circlesRow}>
            {Array.from({ length: pinLength }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.pinCircle,
                  entered > index && styles.pinCircleFilled,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.warningRow}>
          <Ionicons
            name="information-circle-outline"
            size={15}
            color="#666"
          />
          <Text style={styles.warningText}>
            {demoCode ? 'Do not enter your real UPI PIN' : 'Never share your UPI PIN with anyone'}
          </Text>
        </View>

        <View style={styles.keypadContainer}>
          {[
            ["1", "2", "3"],
            ["4", "5", "6"],
            ["7", "8", "9"],
          ].map((row, rowIndex) => (
            <View key={rowIndex} style={styles.keyRow}>
              {row.map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.pillKey}
                  activeOpacity={0.6}
                  onPress={() => onDigit(num)}
                >
                  <Text style={styles.pillKeyText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
          <View style={styles.keyRow}>
            <TouchableOpacity
              style={[styles.pillKey, styles.backspaceKey]}
              activeOpacity={0.6}
              onPress={onBackspace}
            >
              <Ionicons name="backspace-outline" size={26} color="#333" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pillKey}
              activeOpacity={0.6}
              onPress={() => onDigit("0")}
            >
              <Text style={styles.pillKeyText}>0</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pillKey, styles.checkBalanceKey]}
              activeOpacity={0.8}
              onPress={onSubmit}
            >
              <Text style={styles.checkBalanceKeyText}>Check</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
    pinScreen: { flex: 1, backgroundColor: '#EEF2F7' },
    pinHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12 },
    upiLogoRow: { flexDirection: 'row', alignItems: 'center' },
    upiLogoText: { fontSize: 30, fontWeight: '900', fontStyle: 'italic', color: '#3D3D3D', letterSpacing: 1 },
    upiLogoArrow: { fontSize: 16, color: '#F58220', marginLeft: 2, marginTop: 2 },
    upiLogoSub: { fontSize: 6, color: '#666', letterSpacing: 0.3, marginTop: -2, marginBottom: 6 },
    pinBankName: { fontSize: 16, color: '#333', fontWeight: '500' },
    closeBtn: { padding: 4, marginTop: 10 },
    balancePinBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FBE9CF', paddingHorizontal: 20, paddingVertical: 14, marginHorizontal: 12, borderRadius: 4 },
    balancePinTitle: { fontSize: 20, fontWeight: '500', color: '#222' },
    balancePinSubtitle: { fontSize: 15, color: '#444', marginTop: 2 },
    balancePinIcon: { width: 32, height: 32, borderRadius: 6, backgroundColor: '#2F80ED', justifyContent: 'center', alignItems: 'center' },
    pinCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    enterPinTitle: { fontSize: 18, fontWeight: '700', color: '#222', marginBottom: 22 },
    circlesRow: { flexDirection: 'row', alignItems: 'center' },
    pinCircle: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: '#555', marginHorizontal: 13, backgroundColor: 'transparent' },
    pinCircleFilled: { backgroundColor: '#222', borderColor: '#222' },
    warningRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 12 },
    warningText: { fontSize: 14, color: '#555', marginLeft: 4 },
    keypadContainer: { backgroundColor: '#E6ECF4', paddingHorizontal: 10, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 24 : 12 },
    keyRow: { flexDirection: 'row', justifyContent: 'space-between' },
    pillKey: { flex: 1, height: 62, marginHorizontal: 6, marginVertical: 5, borderRadius: 31, backgroundColor: '#F4F7FB', justifyContent: 'center', alignItems: 'center' },
    pillKeyText: { fontSize: 30, color: '#333', fontWeight: '300' },
    backspaceKey: { backgroundColor: '#D3DCEB' },
    checkBalanceKey: { backgroundColor: '#0D3FBF' },
    checkBalanceKeyText: { fontSize: 16, color: '#FFF', fontWeight: '600' },
});
