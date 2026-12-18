import { money } from '../utils/balance';
import PaymentBalance from '../components/PaymentBalance';
import { paymentRequest, validAmount, prepareReceipt } from '../services/payment';
import { colors } from '../constants/theme';
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  TouchableWithoutFeedback,
  Keyboard,
  StatusBar,
  Animated,
  Easing,
} from "react-native";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";

const { width, height } = Dimensions.get("window");

const UpiScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { flowType } = params;
  const request = paymentRequest(params);
  const external = !request.error && !request.internal && flowType !== "bank";
  const [paymentId, setPaymentId] = useState(null);
  const [limit, setLimit] = useState(null);
  const [localDebit, setLocalDebit] = useState(false);
  const accountDebit = external && localDebit;
  const receiverUpiId = request.recipient || "";
  const merchantName = request.name || "Payment";
  const [enabled, setEnabled] = useState(false);
  const submitting = useRef(false);

  // States for Payment
  const [amount, setAmount] = useState(request.amount || "");
  const [pin, setPin] = useState("");
  const [isPinActive, setIsPinActive] = useState(false);
  const pinLength = 4;


  // API & Account States
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const senderUpiId = selectedAccount?.upiIds?.[0] || "";
  const opening = money(selectedAccount?.initital_d);

  // Full-screen payment progress animation
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressInterval = useRef(null);
  const rocketTranslateY = useRef(new Animated.Value(0)).current;
  const rocketAnimation = useRef(null);

  // Helper to clear interval safely
  const stopProgressTimer = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
    if (rocketAnimation.current) {
      rocketAnimation.current.stop();
      rocketAnimation.current = null;
    }
  };

  useEffect(() => {
    setAmount(request.amount || "");
  }, [request.amount, receiverUpiId]);

  // 2. Fetch Active Accounts on Mount
  useEffect(() => {
    if (request.internal || external) fetchActiveAccounts();
    else setLoading(false);
    return () => {
      stopProgressTimer();
    };
  }, [request.internal, external]);

  const fetchActiveAccounts = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync("user_token");
      const response = await fetch(
        `https://glbpay-master.onrender.com/api/app/get-all-active-upi`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();

      if (result && result.data && result.data.length > 0) {
        setEnabled(result.glbTransfers === true);
        setLocalDebit(result.localDebit === true);
        setPaymentId(result.externalTransfers === true || result.localDebit === true ? result.paymentId : null);
        setAccounts(result.data);
        setSelectedAccount(result.data[0]);
      } else {
        Alert.alert("Error", "No active bank accounts found.");
      }
    } catch (error) {
      Alert.alert("Error", "Something went wrong while fetching accounts!");
    } finally {
      setLoading(false);
    }
  };

  const getLastFourDigits = (savingNumber) => {
    if (!savingNumber) return "0000";
    const numStr = savingNumber.toString();
    return numStr.slice(-4);
  };

  const formatAmount = () => {
    const n = parseFloat(amount);
    if (isNaN(n)) return "0.00";
    return n.toFixed(2);
  };

  const handleKeyPress = (num) => {
    if (pin.length < pinLength) {
      setPin((prev) => prev + num);
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0) {
      setPin((prev) => prev.slice(0, -1));
    }
  };

  const handleClosePin = () => {
    if (isProcessing) return;
    setPin("");
    setIsPinActive(false);
  };

  const paymentButtonLabel = () => {
    if (loading) return "Loading…";
    if (!request.internal && !external) return "Payment unavailable";
    if (isProcessing) return "Processing...";
    if (external) return accountDebit ? "Continue to PIN" : "Pay";
    return flowType === "bank" ? "Transfer to GLB Pay" : "Pay with UPI";
  };

  const handlePayWithUpiClick = () => {
    if (external && !paymentId) return Alert.alert("Refresh payment details", "Reopen this screen to refresh your account details.");
    if (!selectedAccount || isProcessing) {
      return;
    }

    if (request.error) return Alert.alert("Payment unavailable", request.error);
    if (!request.internal && !external) return Alert.alert("External payments unavailable", "No money was sent.");
    if (!enabled) return Alert.alert("Payments unavailable", "The server cannot confirm recipient credits yet.");
    if (flowType !== "bank" && !senderUpiId) return Alert.alert("Select an account with an active UPI ID.");
    if (!validAmount(amount)) {
      return Alert.alert("Invalid amount", "Enter ₹1 to ₹2,00,000 with up to two decimal places.");
    }

    if (limit !== null && Number(amount) > limit) return Alert.alert("Insufficient balance");
    Keyboard.dismiss();
    setIsPinActive(true);
  };

  const startProgressTimer = (onComplete) => {
    stopProgressTimer();
    setProgress(0);
    rocketTranslateY.setValue(0);
    const duration = 3000;
    const intervalTime = 100;
    const startedAt = Date.now();

    rocketAnimation.current = Animated.timing(rocketTranslateY, {
      toValue: -height * 0.3,
      duration,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    rocketAnimation.current.start();

    progressInterval.current = setInterval(() => {
      const nextProgress = Math.min(((Date.now() - startedAt) / duration) * 100, 100);
      setProgress(nextProgress);

      if (nextProgress >= 100) {
        stopProgressTimer();
        if (onComplete) onComplete();
      }
    }, intervalTime);
  };

  // Plays the success sound. Uses a standalone player (not a hook) so the
  // sound keeps playing even after this screen unmounts on router.replace.
  const playSuccessSound = async () => {
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      });

      const player = createAudioPlayer(require("../assets/success.mpeg"));
      const subscription = player.addListener(
        "playbackStatusUpdate",
        (status) => {
          if (status.didJustFinish) {
            subscription.remove();
            player.remove();
          }
        },
      );
      player.play();
    } catch (audioErr) {
      console.log("Audio feedback sound error:", audioErr);
    }
  };

  const showReceipt = (transactionId) => {
    setPin("");
    setAmount("");
    if (!accountDebit) playSuccessSound();
    router.replace({ pathname: "/payment-success", params: { transactionId } });
  };

  const pendingPayment = (id, token, details) => {
    const check = async () => {
      try {
        const response = await fetch(
          `https://glbpay-master.onrender.com/api/app/upi-transfer/${id}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const result = await response.json();
        if (prepareReceipt(response.status, result.transaction, details, merchantName)) {
          return showReceipt(result.transaction.transactionId);
        }
        if (response.status === 422) {
          submitting.current = false;
          fetchActiveAccounts();
          return Alert.alert("Payment failed", result.msg);
        }
      } catch {
        // A failed status lookup does not imply a failed payout.
      }
      pendingPayment(id, token, details);
    };
    Alert.alert("Payment pending", "Funds reserved. Do not pay again.", [
      { text: "Check status", onPress: check },
      { text: "View history", onPress: () => router.replace("/money") },
    ], { cancelable: false });
  };

  const handleSubmitPin = async () => {
    if (pin.length !== pinLength) {
      Alert.alert("Required", `Please enter your ${pinLength}-digit UPI PIN`);
      return;
    }

    if (!selectedAccount || isProcessing || submitting.current) return;
    submitting.current = true;

    setIsProcessing(true);
    setIsPinActive(false);

    const currentAmountValue = amount;
    const currentReceiverId = receiverUpiId;
    const currentSenderId = senderUpiId;

    try {
      const token = await SecureStore.getItemAsync("user_token");
      setPin("");
      startProgressTimer(async () => {
        try {
          const isBankFlow = flowType === "bank";

          // Endpoint selection based on flowType
          const endpoint = isBankFlow
            ? `https://glbpay-master.onrender.com/api/app/bank-transfer`
            : `https://glbpay-master.onrender.com/api/app/upi-transfer`;

          // Payload body based on flowType
          const requestBody = isBankFlow
            ? {
                destination: params.destination,
                senderAccountNumber: selectedAccount.saving_number,
                receiverAccountNumber: currentReceiverId,
                amount: Number(currentAmountValue),
                upiPin: pin,
                note: "GLB Pay Transfer",
              }
            : {
                ...(external && { paymentId, ...(localDebit && { localDebit: true }) }),
                senderUpiId: currentSenderId,
                receiverUpiId: currentReceiverId,
                amount: Number(currentAmountValue),
                upiPin: pin,
                note: "GLB Pay Transfer",
              };

          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(requestBody),
          });

          const result = await response.json();

          const transaction = result?.transaction;
          if (prepareReceipt(response.status, transaction, requestBody, merchantName)) {
            showReceipt(transaction.transactionId);
          } else {
            stopProgressTimer();
            setIsProcessing(false);
            setProgress(0);
            if (external && response.status === 202 && paymentId === result.paymentId) {
              return pendingPayment(paymentId, token, {
                paymentId, senderUpiId: currentSenderId, receiverUpiId: currentReceiverId,
                amount: Number(currentAmountValue),
              });
            }
            if (response.status === 422 && external) {
              fetchActiveAccounts();
            }
            if (response.status < 400 || response.status >= 500) {
              Alert.alert("Payment not confirmed", "Check transaction history before retrying.", [
                { text: "View history", onPress: () => router.replace("/money") }
              ], { cancelable: false });
              return;
            }
            submitting.current = false;
            if (response.status === 401) setIsPinActive(true);
            Alert.alert(
              "Payment Failed",
              result.msg || "Something went wrong during transfer",
            );
          }
        } catch (error) {
          stopProgressTimer();
          setIsProcessing(false);
          setProgress(0);
          Alert.alert("Payment not confirmed", "Check transaction history before retrying.", [
            { text: "View history", onPress: () => router.replace("/money") }
          ], { cancelable: false });
        }
      });
    } catch (error) {
      stopProgressTimer();
      setIsProcessing(false);
      setProgress(0);
      submitting.current = false;
      Alert.alert(
        "Verification Error",
        "Unable to verify UPI PIN right now. Try again.",
      );
      setIsPinActive(true);
    }
  };

  // Keypad row renderer (pill style keys)
  const renderNumberRow = (nums) => (
    <View style={styles.keyRow}>
      {nums.map((num) => (
        <TouchableOpacity
          key={num}
          style={styles.pillKey}
          activeOpacity={0.6}
          onPress={() => handleKeyPress(num)}
          disabled={isProcessing}
        >
          <Text style={styles.pillKeyText}>{num}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Header */}
          <View style={styles.amountHeader}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backClick}
              disabled={isProcessing}
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={isProcessing ? "#AAA" : "#333"}
              />
            </TouchableOpacity>
            <Text style={styles.amountHeaderTitle}>{accountDebit ? "Account debit" : "Pay money"}</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Container Wrapper */}
          <View style={styles.upperContentContainer}>
            <View style={styles.merchantCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {merchantName ? merchantName.charAt(0).toUpperCase() : "M"}
                </Text>
              </View>
              <Text style={styles.merchantName}>{merchantName}</Text>
              {receiverUpiId ? (
                <Text style={styles.merchantUpi}>{receiverUpiId}</Text>
              ) : (
                <Text style={styles.merchantUpi}>Paying Securely via UPI</Text>
              )}
              <Text
                style={{
                  color: "green",
                  fontSize: 12,
                  marginTop: 5,
                  fontWeight: "bold",
                }}
              >
                {external ? (accountDebit ? "Account debit" : "UPI") : `Mode: ${flowType ? flowType.toUpperCase() : "DEFAULT/UPI"}`}
              </Text>
            </View>

            <Text style={styles.summary}>
              {request.amount ? 'Requested amount ₹' + Number(request.amount).toFixed(2) : 'Enter payment amount'}
            </Text>
            {!request.internal && !external && (
              <Text style={styles.problem}>{request.error || "External payments are unavailable. No money will be sent."}</Text>
            )}
            {/* Amount Input */}
            <View style={styles.inputSection}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={[styles.amountInput, external && { width: Math.max(90, amount.length * 30) }]}
                placeholder="0"
                placeholderTextColor="#BBB"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={(text) => {
                  setAmount(text);
                }}
                editable={!isPinActive && !isProcessing && !(external && request.amount)}
                autoFocus={!request.amount && (request.internal || external)}
                maxLength={9}
              />
            </View>

            {/* Bank Account Selector */}
            {(request.internal || external) && <View style={styles.dropdownWrapper}>
              <Text style={styles.dropdownLabel}>Debited From:</Text>
              <TouchableOpacity
                style={[
                  styles.dropdownButton,
                  isProcessing && { opacity: 0.6 },
                ]}
                onPress={() => setDropdownOpen(true)}
                disabled={isProcessing}
              >
                <Ionicons
                  name="business"
                  size={20}
                  color="#1C3383"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.dropdownButtonText}>
                  {selectedAccount
                    ? `${external ? "Account" : "GLB Pay"} (${getLastFourDigits(selectedAccount.saving_number)})`
                    : "Select Bank Account"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color="#666"
                  style={{ marginLeft: "auto" }}
                />
              </TouchableOpacity>
              <Text style={styles.summary}>
                Account opening deposit {loading ? "…" : selectedAccount ? "₹" + opening.toFixed(2) : "unavailable"}
              </Text>
              {selectedAccount && enabled && !isProcessing && !isPinActive && (
                <PaymentBalance onLimit={setLimit} amount={validAmount(amount) ? Number(amount) : null} key={selectedAccount.saving_number} accountNumber={selectedAccount.saving_number} />
              )}
              {senderUpiId ? (
                <Text style={styles.senderUpiText}>UPI ID: {senderUpiId}</Text>
              ) : null}
            </View>}
          </View>
        </ScrollView>

        {/* Primary Bottom Action Button */}
        <View style={styles.bottomButtonContainer}>
          {accountDebit && (
            <Text style={[styles.summary, { marginBottom: 12 }]}>
              This deducts money from your account without paying the recipient.
            </Text>
          )}
          <TouchableOpacity
            style={[
              styles.payWithUpiBtn,
              isProcessing && { opacity: 0.6, backgroundColor: "#555" },
            ]}
            onPress={handlePayWithUpiClick}
            disabled={loading || isProcessing || (!request.internal && !external)}
          >
            <View style={styles.btnContentRow}>
              <Text style={styles.payWithUpiText}>
                {paymentButtonLabel()}
              </Text>
              <View style={styles.checkIconCircle}>
                <Ionicons
                  name="checkmark"
                  size={16}
                  color={isProcessing ? "#555" : "#1C3383"}
                />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* --- FULL SCREEN UPI PIN INTERFACE (UPI app style) --- */}
        {isPinActive && (
          <View style={styles.pinScreen}>
            {/* Header: UPI logo + bank name + close */}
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
                  {external ? "Account ••••" : "GLB Pay - "}{getLastFourDigits(selectedAccount?.saving_number)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleClosePin}
                style={styles.closeBtn}
                disabled={isProcessing}
              >
                <Ionicons name="close" size={30} color="#444" />
              </TouchableOpacity>
            </View>

            {/* Pay banner */}
            <View style={styles.payBanner}>
              <View>
                <Text style={styles.payBannerAmount}>
                  {accountDebit ? "Debit" : "Pay"} ₹{formatAmount()}
                </Text>
                <Text style={styles.payBannerTo} numberOfLines={1}>
                  {accountDebit ? "No transfer to recipient" : `To ${merchantName}`}
                </Text>
              </View>
              <View style={styles.payBannerRight}>
                <Text style={styles.payBannerArrow}>₹→</Text>
                <View style={styles.payBannerIconBox}>
                  <Ionicons name="person" size={14} color="#FFF" />
                </View>
              </View>
            </View>

            {/* Enter PIN */}
            <View style={styles.pinCenter}>
              <Text style={styles.enterPinTitle}>Enter your PIN</Text>
              <View style={styles.circlesRow}>
                {Array(pinLength)
                  .fill(0)
                  .map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.pinCircle,
                        pin.length > index && styles.pinCircleFilled,
                      ]}
                    />
                  ))}
              </View>
            </View>

            {/* Warning note */}
            <View style={styles.warningRow}>
              <Ionicons
                name="information-circle-outline"
                size={15}
                color="#666"
              />
              <Text style={styles.warningText}>
                Never enter your UPI PIN to receive money
              </Text>
            </View>

            {/* Keypad */}
            <View style={styles.keypadContainer}>
              {renderNumberRow(["1", "2", "3"])}
              {renderNumberRow(["4", "5", "6"])}
              {renderNumberRow(["7", "8", "9"])}

              <View style={styles.keyRow}>
                <TouchableOpacity
                  style={[styles.pillKey, styles.backspaceKey]}
                  activeOpacity={0.6}
                  onPress={handleBackspace}
                  disabled={isProcessing}
                >
                  <Ionicons name="backspace-outline" size={26} color="#333" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.pillKey}
                  activeOpacity={0.6}
                  onPress={() => handleKeyPress("0")}
                  disabled={isProcessing}
                >
                  <Text style={styles.pillKeyText}>0</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.pillKey, styles.payKey]}
                  activeOpacity={0.8}
                  onPress={handleSubmitPin}
                  disabled={isProcessing}
                >
                  <Text style={styles.payKeyText}>{accountDebit ? "Debit" : "Pay"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Account Selection Modal */}
        <Modal
          visible={dropdownOpen}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setDropdownOpen(false)}
        >
          <TouchableWithoutFeedback onPress={() => setDropdownOpen(false)}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Choose Bank Account</Text>
                <ScrollView>
                  {accounts.map((item, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.accountItem,
                        selectedAccount?.saving_number === item.saving_number &&
                          styles.selectedAccountItem,
                      ]}
                      onPress={() => {
                        setSelectedAccount(item);
                        setDropdownOpen(false);
                      }}
                    >
                      <Ionicons
                        name="business-outline"
                        size={22}
                        color="#1C3383"
                      />
                      <View style={{ marginLeft: 12 }}>
                        <Text style={styles.accountBankName}>{external ? "Account" : "GLB Pay"}</Text>
                        <Text style={styles.accountDetails}>
                          A/C: ******{getLastFourDigits(item.saving_number)}
                        </Text>
                      </View>
                      {selectedAccount?.saving_number === item.saving_number && (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color="green"
                          style={{ marginLeft: "auto" }}
                        />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        {/* Full-screen payment launch animation */}
        <Modal
          visible={isProcessing}
          transparent={false}
          animationType="fade"
          statusBarTranslucent
        >
          <SafeAreaView style={styles.fullScreenProcessing}>
            <StatusBar barStyle="light-content" backgroundColor="#0B1020" />

            <View style={styles.processingHeader}>
              <View style={styles.processingBrandMark}>
                <Ionicons name="shield-checkmark" size={20} color="#7DE3C3" />
              </View>
              <View style={styles.processingBrandCopy}>
                <Text style={styles.processingBrandName}>{external ? (accountDebit ? "ACCOUNT" : "UPI") : "GLB PAY"}</Text>
                <Text style={styles.processingBrandLabel}>{accountDebit ? "DEBIT" : "SECURE TRANSFER"}</Text>
              </View>
              <View style={styles.processingLiveBadge}>
                <View style={styles.processingLiveDot} />
                <Text style={styles.processingLiveText}>LIVE</Text>
              </View>
            </View>

            <View style={styles.launchScene}>
              <View style={styles.launchTrail} />
              <View style={styles.launchGlow} />
              <Animated.View
                style={[
                  styles.rocketLaunch,
                  { transform: [{ translateY: rocketTranslateY }] },
                ]}
              >
                <Ionicons name="rocket" size={58} color="#FFFFFF" />
                <View style={styles.rocketFlame}>
                  <Ionicons name="flame" size={22} color="#FF9F43" />
                </View>
              </Animated.View>
            </View>

            <View style={styles.processingMessage}>
              <Text style={styles.processingTitle}>{accountDebit ? "Recording debit" : "Sending payment"}</Text>
              <Text style={styles.processingAmount}>₹{amount}</Text>
              <Text style={styles.processingRecipient}>{accountDebit ? "Account ••••" + getLastFourDigits(selectedAccount?.saving_number) : `to ${merchantName}`}</Text>
              <Text style={styles.processingSubtitle}>
                {accountDebit ? "Keep this screen open." : "Keep this screen open while we securely process your transfer."}
              </Text>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>{accountDebit ? "PROGRESS" : "PAYMENT PROGRESS"}</Text>
                <Text style={styles.progressPercent}>
                  {Math.round(progress)}%
                </Text>
              </View>
              <View style={styles.progressBarTrack}>
                <View
                  style={[styles.progressBarFill, { width: `${progress}%` }]}
                />
              </View>
              <View style={styles.processingSecureNote}>
                <Ionicons name="lock-closed" size={13} color="#7DE3C3" />
                <Text style={styles.processingSecureText}>
                  {accountDebit ? "Processing account debit" : "Your payment is protected"}
                </Text>
              </View>
            </View>
          </SafeAreaView>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF" },
  scrollContainer: { flexGrow: 1 },
  summary: { color: colors.deep, fontWeight: "700", fontSize: 16, marginTop: 12, textAlign: "center" },
  problem: { color: colors.danger, textAlign: "center", marginTop: 8 },
  amountHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginTop: Platform.OS === "ios" ? 10 : 25,
  },
  backClick: { padding: 4 },
  amountHeaderTitle: { fontSize: 18, fontWeight: "600", color: "#333" },
  upperContentContainer: {
    flexGrow: 1,
    justifyContent: "flex-start",
    paddingTop: height * 0.02,
  },
  merchantCard: {
    alignItems: "center",
    marginBottom: 15,
    paddingHorizontal: 20,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: "#1C3383",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  merchantName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1C3383",
    textAlign: "center",
  },
  merchantUpi: { fontSize: 13, color: "#666", marginTop: 4 },
  inputSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 5,
  },
  currencySymbol: {
    fontSize: 42,
    fontWeight: "500",
    color: "#333",
    marginRight: 4,
  },
  amountInput: {
    fontSize: 46,
    fontWeight: "700",
    color: "#333",
    minWidth: 90,
    textAlign: "left",
  },

  dropdownWrapper: { paddingHorizontal: 30, marginTop: 25 },
  dropdownLabel: {
    fontSize: 13,
    color: "#666",
    marginBottom: 8,
    fontWeight: "600",
  },
  dropdownButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#CCC",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    backgroundColor: "#F9F9F9",
  },
  dropdownButtonText: { fontSize: 15, color: "#333", fontWeight: "500" },
  senderUpiText: { fontSize: 11, color: "#888", marginTop: 6, paddingLeft: 4 },

  bottomButtonContainer: {
    paddingHorizontal: 30,
    paddingBottom: Platform.OS === "ios" ? 25 : 35,
    backgroundColor: "#FFF",
  },
  payWithUpiBtn: {
    backgroundColor: "#1C3383",
    paddingVertical: 15,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  btnContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  payWithUpiText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  checkIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },

  /* ---------- UPI PIN FULL SCREEN ---------- */
  pinScreen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#EEF2F7",
    zIndex: 50,
    elevation: 50,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight || 24 : 0,
  },
  pinHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
  },
  upiLogoRow: { flexDirection: "row", alignItems: "center" },
  upiLogoText: {
    fontSize: 30,
    fontWeight: "900",
    fontStyle: "italic",
    color: "#3D3D3D",
    letterSpacing: 1,
  },
  upiLogoArrow: {
    fontSize: 16,
    color: "#F58220",
    marginLeft: 2,
    marginTop: 2,
  },
  upiLogoSub: {
    fontSize: 6,
    color: "#666",
    letterSpacing: 0.3,
    marginTop: -2,
    marginBottom: 6,
  },
  pinBankName: { fontSize: 16, color: "#333", fontWeight: "500" },
  closeBtn: { padding: 4, marginTop: 10 },

  payBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FBE9CF",
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginHorizontal: 12,
    borderRadius: 4,
  },
  payBannerAmount: { fontSize: 20, fontWeight: "500", color: "#222" },
  payBannerTo: {
    fontSize: 15,
    color: "#444",
    marginTop: 2,
    maxWidth: width * 0.55,
  },
  payBannerRight: { flexDirection: "row", alignItems: "center" },
  payBannerArrow: { fontSize: 20, color: "#333", marginRight: 8 },
  payBannerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: "#2F80ED",
    justifyContent: "center",
    alignItems: "center",
  },

  pinCenter: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  enterPinTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#222",
    marginBottom: 22,
  },
  circlesRow: { flexDirection: "row", alignItems: "center" },
  pinCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: "#555",
    marginHorizontal: 13,
    backgroundColor: "transparent",
  },
  pinCircleFilled: { backgroundColor: "#222", borderColor: "#222" },

  warningRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
  },
  warningText: { fontSize: 14, color: "#555", marginLeft: 4 },

  keypadContainer: {
    backgroundColor: "#E6ECF4",
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 24 : 12,
  },
  keyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pillKey: {
    flex: 1,
    height: 62,
    marginHorizontal: 6,
    marginVertical: 5,
    borderRadius: 31,
    backgroundColor: "#F4F7FB",
    justifyContent: "center",
    alignItems: "center",
  },
  pillKeyText: { fontSize: 30, color: "#333", fontWeight: "300" },
  backspaceKey: { backgroundColor: "#D3DCEB" },
  payKey: { backgroundColor: "#0D3FBF" },
  payKeyText: { fontSize: 20, color: "#FFF", fontWeight: "600" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: height * 0.5,
    width: "100%",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginBottom: 15,
    textAlign: "center",
  },
  accountItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  selectedAccountItem: {
    backgroundColor: "#F0F4FF",
    borderRadius: 8,
    paddingHorizontal: 5,
  },
  accountBankName: { fontSize: 15, fontWeight: "600", color: "#333" },
  accountDetails: { fontSize: 12, color: "#666", marginTop: 2 },
  fullScreenProcessing: {
    flex: 1,
    backgroundColor: "#0B1020",
    paddingHorizontal: 26,
    paddingBottom: Platform.OS === "ios" ? 20 : 14,
  },
  processingHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
  },
  processingBrandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#172A3C",
    justifyContent: "center",
    alignItems: "center",
  },
  processingBrandCopy: { flex: 1, marginLeft: 12 },
  processingBrandName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  processingBrandLabel: {
    color: "#8493A8",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginTop: 3,
  },
  processingLiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#29483F",
    backgroundColor: "#122820",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  processingLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#7DE3C3",
    marginRight: 6,
  },
  processingLiveText: {
    color: "#7DE3C3",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  launchScene: {
    flex: 1,
    minHeight: 230,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  launchTrail: {
    position: "absolute",
    top: 12,
    bottom: 12,
    width: 2,
    backgroundColor: "#1D2B40",
  },
  launchGlow: {
    position: "absolute",
    bottom: 18,
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "rgba(70, 139, 255, 0.14)",
  },
  rocketLaunch: {
    position: "absolute",
    bottom: 38,
    alignItems: "center",
  },
  rocketFlame: { position: "absolute", bottom: -16 },
  processingMessage: {
    alignItems: "center",
    marginBottom: 28,
  },
  processingTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#FFFFFF",
    textAlign: "center",
  },
  processingAmount: {
    fontSize: 34,
    fontWeight: "800",
    color: "#7DE3C3",
    marginTop: 10,
  },
  processingRecipient: {
    color: "#C2CDDA",
    fontSize: 15,
    marginTop: 2,
  },
  processingSubtitle: {
    fontSize: 12,
    color: "#8493A8",
    textAlign: "center",
    marginTop: 16,
    lineHeight: 18,
    maxWidth: width * 0.78,
  },
  progressSection: { marginBottom: 14 },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  progressLabel: {
    color: "#8493A8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  progressBarTrack: {
    width: "100%",
    height: 8,
    backgroundColor: "#263449",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#7DE3C3",
    borderRadius: 4,
  },
  progressPercent: { fontSize: 13, fontWeight: "700", color: "#7DE3C3" },
  processingSecureNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
  },
  processingSecureText: {
    color: "#8493A8",
    fontSize: 11,
    marginLeft: 6,
  },
});

export default UpiScreen;
