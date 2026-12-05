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
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";

const { width, height } = Dimensions.get("window");

const UpiScreen = () => {
  const router = useRouter();
  const { upiData, flowType } = useLocalSearchParams();

  // States for Payment
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [isPinActive, setIsPinActive] = useState(false);
  const pinLength = 4;
  const [merchantName, setMerchantName] = useState("Verified Merchant");

  // API & Account States
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // UPI / Bank Specific States
  const [senderUpiId, setSenderUpiId] = useState("");
  const [receiverUpiId, setReceiverUpiId] = useState("");

  // Professional 5-Second Progress Bar States
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressInterval = useRef(null);

  // Helper to clear interval safely
  const stopProgressTimer = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
  };

  // 1. Extract Details from QR / upiData
  useEffect(() => {
    if (upiData) {
      const rawData = upiData.toString().trim();

      if (rawData.toLowerCase().startsWith("upi://")) {
        const nameMatch = rawData.match(/[?&]pn=([^&]+)/);
        setMerchantName(
          nameMatch ? decodeURIComponent(nameMatch[1]) : "Verified Merchant",
        );

        const paMatch = rawData.match(/[?&]pa=([^&]+)/);
        if (paMatch) {
          setReceiverUpiId(decodeURIComponent(paMatch[1]));
        }
      } else if (rawData.includes("@")) {
        setReceiverUpiId(rawData);
        const handlePrefix = rawData.split("@")[0];
        setMerchantName(
          handlePrefix
            ? handlePrefix.replace(/[._-]/g, " ").toUpperCase()
            : "UPI User",
        );
      } else {
        setReceiverUpiId(rawData);
        setMerchantName(rawData.toUpperCase() || "UPI User");
      }
    }
  }, [upiData, flowType]);

  // 2. Fetch Active Accounts on Mount
  useEffect(() => {
    fetchActiveAccounts();
    return () => {
      stopProgressTimer();
    };
  }, []);

  // Fetch Sender's UPI ID when Account changes (if UPI flow)
  useEffect(() => {
    if (selectedAccount && flowType === "upi") {
      fetchSenderUpiDetails(selectedAccount.saving_number);
    }
  }, [selectedAccount, flowType]);

  const fetchSenderUpiDetails = async (accountNumber) => {
    try {
      const token = await SecureStore.getItemAsync("user_token");
      const response = await fetch(
        `https://glbpay.onrender.com/api/app/get-primary-upi/${accountNumber}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();
      if (result && result.upiId) {
        setSenderUpiId(result.upiId);
      }
    } catch (error) {
      console.error("Error fetching sender UPI details:", error);
    }
  };

  const fetchActiveAccounts = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync("user_token");
      const response = await fetch(
        `https://glbpay.onrender.com/api/app/get-all-active-upi`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();

      if (result && result.data && result.data.length > 0) {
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

  const handlePayWithUpiClick = () => {
    if (!selectedAccount || isProcessing) {
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount)) {
      Alert.alert("Error", "Please Enter a valid number");
      return;
    }
    if (parsedAmount < 1) {
      Alert.alert("Limit Error", "Minimum 1 INR is required");
      return;
    }
    if (parsedAmount > 200000) {
      Alert.alert("Limit Error", "Maximum transfer limit is 200000");
      return;
    }

    Keyboard.dismiss();
    setIsPinActive(true);
  };

  const startProgressTimer = (onComplete) => {
    stopProgressTimer();
    setProgress(0);
    const duration = 5000;
    const intervalTime = 100;
    const step = (intervalTime / duration) * 100;

    progressInterval.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          stopProgressTimer();
          setTimeout(() => {
            if (onComplete) onComplete();
          }, 100);
          return 100;
        }
        return prev + step;
      });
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

  const handleSubmitPin = async () => {
    if (pin.length !== pinLength) {
      Alert.alert("Required", `Please enter your ${pinLength}-digit UPI PIN`);
      return;
    }

    if (!selectedAccount || isProcessing) return;

    setIsProcessing(true);
    setIsPinActive(false);

    const currentAmountValue = amount;
    const currentReceiverId = receiverUpiId;
    const currentSenderId = senderUpiId;
    const currentMerchantName = merchantName;

    try {
      const token = await SecureStore.getItemAsync("user_token");
      const checkPinResponse = await fetch(
        `https://glbpay.onrender.com/api/app/get-upi-pin?accountNumber=${selectedAccount.saving_number}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      const pinData = await checkPinResponse.json();

      if (pinData && pinData.upiPin === pin) {
        startProgressTimer(async () => {
          try {
            const isBankFlow = flowType === "bank";

            // Endpoint selection based on flowType
            const endpoint = isBankFlow
              ? `https://glbpay.onrender.com/api/app/bank-transfer`
              : `https://glbpay.onrender.com/api/app/upi-transfer`;

            // Payload body based on flowType
            const requestBody = isBankFlow
              ? {
                  senderAccountNumber: selectedAccount.saving_number,
                  receiverAccountNumber: currentReceiverId,
                  amount: parseFloat(currentAmountValue),
                  upiPin: pin,
                  note: "GLB Pay Transfer",
                }
              : {
                  senderUpiId: currentSenderId,
                  receiverUpiId: currentReceiverId,
                  amount: parseFloat(currentAmountValue),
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

            const isSuccess =
              response.ok ||
              result.msg === "UPI transfer completed successfully !" ||
              result.msg === "Bank transfer completed successfully !";

            if (isSuccess) {
              setPin("");
              setAmount("");

              playSuccessSound();

              router.replace({
                pathname: "/payment-success",
                params: {
                  amount: currentAmountValue,
                  merchantName: currentMerchantName,
                  receiverUpiId: currentReceiverId,
                  senderUpiId: currentSenderId,
                  senderBankName: "GLB Pay Savings Account",
                  receiverBankName: currentMerchantName.includes("@")
                    ? "Receiver Bank Account"
                    : `${currentMerchantName}'s Bank`,
                },
              });
            } else {
              stopProgressTimer();
              setIsProcessing(false);
              setProgress(0);
              Alert.alert(
                "Payment Failed",
                result.msg || "Something went wrong during transfer",
              );
            }
          } catch (error) {
            stopProgressTimer();
            setIsProcessing(false);
            setProgress(0);
            Alert.alert("Error", "API request failed!");
          }
        });
      } else {
        stopProgressTimer();
        setIsProcessing(false);
        setProgress(0);
        Alert.alert("Security Error", "Invalid UPI PIN. Please try again!");
        setPin("");
        setIsPinActive(true);
      }
    } catch (error) {
      stopProgressTimer();
      setIsProcessing(false);
      setProgress(0);
      Alert.alert(
        "Verification Error",
        "Unable to verify UPI PIN right now. Try again.",
      );
      setIsPinActive(true);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContainer,
            isPinActive && { justifyContent: "flex-end" },
          ]}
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
            <Text style={styles.amountHeaderTitle}>Pay money</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Container Wrapper */}
          <View
            style={[
              styles.upperContentContainer,
              isPinActive && styles.upperContentCenter,
            ]}
          >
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
                Mode: {flowType ? flowType.toUpperCase() : "DEFAULT/UPI"}
              </Text>
            </View>

            {/* Amount Input */}
            <View style={styles.inputSection}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0"
                placeholderTextColor="#BBB"
                keyboardType="numeric"
                value={amount}
                onChangeText={(text) => {
                  setAmount(text);
                  if (isPinActive) setIsPinActive(false);
                }}
                showSoftInputOnFocus={!isPinActive}
                editable={!isPinActive && !isProcessing}
                autoFocus={true}
                maxLength={9}
              />
            </View>

            {/* Bank Account Selector */}
            {!isPinActive && (
              <View style={styles.dropdownWrapper}>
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
                      ? `GLB Pay (${getLastFourDigits(selectedAccount.saving_number)})`
                      : "Select Bank Account"}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color="#666"
                    style={{ marginLeft: "auto" }}
                  />
                </TouchableOpacity>
                {senderUpiId ? (
                  <Text style={styles.senderUpiText}>
                    UPI ID: {senderUpiId}
                  </Text>
                ) : null}
              </View>
            )}
          </View>

          {/* --- UPI PIN INTERFACE --- */}
          {isPinActive && (
            <View style={styles.pinSectionWrapper}>
              <View style={styles.pinBankDetailsHeader}>
                <Text style={styles.pinBankText}>
                  Paying via: GLB Pay{" "}
                  {getLastFourDigits(selectedAccount?.saving_number)}
                </Text>
              </View>

              <View style={styles.pinBody}>
                <View style={styles.labelRow}>
                  <Text style={styles.enterPinLabel}>ENTER UPI PIN</Text>
                </View>

                <View style={styles.linesContainer}>
                  {Array(pinLength)
                    .fill(0)
                    .map((_, index) => (
                      <View key={index} style={styles.lineWrapper}>
                        {pin.length > index ? (
                          <Text style={styles.pinCharText}>●</Text>
                        ) : (
                          <View style={styles.emptyLineIndicator} />
                        )}
                      </View>
                    ))}
                </View>
              </View>

              {/* Custom Numeric Keypad */}
              <View style={styles.keypadGrid}>
                <View style={styles.gridRow}>
                  {["1", "2", "3"].map((num) => (
                    <TouchableOpacity
                      key={num}
                      style={styles.gridKey}
                      onPress={() => handleKeyPress(num)}
                      disabled={isProcessing}
                    >
                      <Text style={styles.gridKeyText}>{num}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.gridRow}>
                  {["4", "5", "6"].map((num) => (
                    <TouchableOpacity
                      key={num}
                      style={styles.gridKey}
                      onPress={() => handleKeyPress(num)}
                      disabled={isProcessing}
                    >
                      <Text style={styles.gridKeyText}>{num}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.gridRow}>
                  {["7", "8", "9"].map((num) => (
                    <TouchableOpacity
                      key={num}
                      style={styles.gridKey}
                      onPress={() => handleKeyPress(num)}
                      disabled={isProcessing}
                    >
                      <Text style={styles.gridKeyText}>{num}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.gridRow}>
                  <TouchableOpacity
                    style={styles.gridKey}
                    onPress={handleBackspace}
                    disabled={isProcessing}
                  >
                    <Ionicons
                      name="backspace"
                      size={24}
                      color={isProcessing ? "#AAA" : "#000"}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.gridKey}
                    onPress={() => handleKeyPress("0")}
                    disabled={isProcessing}
                  >
                    <Text style={styles.gridKeyText}>0</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.gridKey}
                    onPress={handleSubmitPin}
                    disabled={isProcessing}
                  >
                    <Text
                      style={[
                        styles.submitKeyText,
                        isProcessing && { color: "#AAA" },
                      ]}
                    >
                      SUBMIT
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Primary Bottom Action Button */}
        {!isPinActive && (
          <View style={styles.bottomButtonContainer}>
            <TouchableOpacity
              style={[
                styles.payWithUpiBtn,
                isProcessing && { opacity: 0.6, backgroundColor: "#555" },
              ]}
              onPress={handlePayWithUpiClick}
              disabled={isProcessing}
            >
              <View style={styles.btnContentRow}>
                <Text style={styles.payWithUpiText}>
                  {isProcessing ? "Processing..." : "Pay with UPI"}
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
                        selectedAccount?.id === item.id &&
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
                        <Text style={styles.accountBankName}>GLB Pay</Text>
                        <Text style={styles.accountDetails}>
                          A/C: ******{getLastFourDigits(item.saving_number)}
                        </Text>
                      </View>
                      {selectedAccount?.id === item.id && (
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

        {/* 5 Seconds Smooth Progress Modal */}
        <Modal visible={isProcessing} transparent={true} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.processingCard}>
              <ActivityIndicator
                size="large"
                color="#1C3383"
                style={{ marginBottom: 15 }}
              />
              <Text style={styles.processingTitle}>Processing Payment...</Text>
              <Text style={styles.processingSubtitle}>
                Please wait while we securely process your transfer of ₹{amount}
              </Text>

              <View style={styles.progressBarTrack}>
                <View
                  style={[styles.progressBarFill, { width: `${progress}%` }]}
                />
              </View>

              <Text style={styles.progressPercent}>
                {Math.round(progress)}%
              </Text>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF" },
  scrollContainer: { flexGrow: 1 },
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
    flex: 1,
    justifyContent: "flex-start",
    paddingTop: height * 0.02,
  },
  upperContentCenter: {
    justifyContent: "center",
    flex: 1,
    paddingTop: 0,
    marginBottom: 10,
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

  pinSectionWrapper: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: "#EEE",
    backgroundColor: "#FFF",
  },
  pinBankDetailsHeader: {
    paddingVertical: 10,
    backgroundColor: "#F0F4FF",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E2E2",
  },
  pinBankText: { fontSize: 13, fontWeight: "600", color: "#1C3383" },
  pinBody: {
    alignItems: "center",
    paddingTop: height * 0.03,
    paddingBottom: height * 0.02,
  },
  labelRow: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  enterPinLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#777",
    letterSpacing: 0.5,
  },
  linesContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "60%",
  },
  lineWrapper: {
    width: 35,
    height: 40,
    marginHorizontal: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyLineIndicator: {
    width: "100%",
    height: 2,
    backgroundColor: "#999",
    marginTop: 20,
  },
  pinCharText: { fontSize: 24, fontWeight: "700", color: "#000" },
  keypadGrid: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E2E2",
  },
  gridRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E2E2",
  },
  gridKey: {
    flex: 1,
    height: height * 0.075,
    minHeight: 58,
    justifyContent: "center",
    alignItems: "center",
    borderRightWidth: 1,
    borderRightColor: "#E2E2E2",
    backgroundColor: "#FFFFFF",
  },
  gridKeyText: { fontSize: 24, color: "#000", fontWeight: "400" },
  submitKeyText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#000",
    letterSpacing: 0.5,
  },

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
  processingOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  processingCard: {
    backgroundColor: "#FFF",
    width: width * 0.85,
    padding: 25,
    borderRadius: 16,
    alignItems: "center",
  },
  processingTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1C3383",
    marginBottom: 8,
    textAlign: "center",
  },
  processingSubtitle: {
    fontSize: 12,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  progressBarTrack: {
    width: "100%",
    height: 6,
    backgroundColor: "#E2E2E2",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBarFill: { height: "100%", backgroundColor: "#1C3383" },
  progressPercent: { fontSize: 14, fontWeight: "700", color: "#1C3383" },
});

export default UpiScreen;
