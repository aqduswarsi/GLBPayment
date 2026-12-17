import { colors, spacing, radius, fontSizes } from '../../constants/theme';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground, Dimensions, Alert } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as Clipboard from 'expo-clipboard';

const { width } = Dimensions.get('window');

const Profile = () => {
  const router = useRouter();

  // Dynamic Profile States
  const [userName, setUserName] = useState('Loading...');
  const [userInitial, setUserInitial] = useState('L');
  const [upiId, setUpiId] = useState('Loading...');
  const [phoneNumber, setPhoneNumber] = useState('Loading...');
  const [isCopied, setIsCopied] = useState(false);

  // Copy GLB  ID function
  const handleCopyUpi = async () => {
    if (upiId) {
      await Clipboard.setStringAsync(upiId);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  // Logout Function Logic
  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you wants to logout ?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              // 1. Delete token from SecureStore
              await SecureStore.deleteItemAsync('user_token');
              // 2. Redirect to index/login page
              router.replace('/login');
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert("Error", "Logout karne me koi dikkat aayi.");
            }
          }
        }
      ]
    );
  };

  // Handle option press with alert (no navigation)
  const handleOptionPress = (optionName) => {
    Alert.alert(
      "Coming Soon",
      `${optionName} feature will be available soon!`,
      [{ text: "OK", style: "default" }]
    );
  };

  // Fetch Consumer Profile & Active GLB  API Logic
  useEffect(() => {
    const fetchUserProfileAndUpi = async () => {
      try {
        const token = await SecureStore.getItemAsync('user_token');

        if (token) {
          const authHeaders = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          };

          // 1. Fetch Consumer Profile API
          const profileResponse = await fetch('https://glbpay-master.onrender.com/api/app/consumer-profile', {
            method: 'GET',
            headers: authHeaders,
          });

          const profileResult = await profileResponse.json();
          const userData = profileResult?.data || profileResult?.user || profileResult || {};

          // Extract name, initials, and phone
          const fetchedName = userData?.name || userData?.fullName || '';
          if (fetchedName) {
            setUserName(fetchedName);
            setUserInitial(fetchedName.trim().charAt(0).toUpperCase());
          }

          if (userData?.phone || userData?.mobile) {
            setPhoneNumber(userData.phone || userData.mobile);
          }

          if (userData?.upiId) {
            setUpiId(userData.upiId);
          }

          // 2. Fetch All Active GLB  API
          const upiResponse = await fetch('https://glbpay-master.onrender.com/api/app/get-all-active-upi', {
            method: 'GET',
            headers: authHeaders,
          });

          const upiResult = await upiResponse.json();

          // Pick the first upiId from the first account in response
          if (upiResult?.data && Array.isArray(upiResult.data) && upiResult.data.length > 0) {
            const firstAccount = upiResult.data[0];
            if (firstAccount?.upiIds && Array.isArray(firstAccount.upiIds) && firstAccount.upiIds.length > 0) {
              setUpiId(firstAccount.upiIds[0]);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching profile or active GLB  data:', error);
      }
    };

    fetchUserProfileAndUpi();
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Full Width Profile Header */}
        <ImageBackground
          source={require('../../assets/glb_pay_profile.png')}
          style={styles.headerBg}
          imageStyle={{ opacity: 0.1, resizeMode: 'stretch' }}
        >
          <View style={styles.headerOverlay}>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{userName}</Text>

              {/* GLB  ID + Copy Option */}
              <View style={styles.upiRow}>
                <Text style={styles.upiId}>GLB  ID: {upiId}</Text>
                <TouchableOpacity onPress={handleCopyUpi} style={styles.copyBtn} activeOpacity={0.7}>
                  <Ionicons name={isCopied ? "checkmark-circle" : "copy-outline"} size={18} color={isCopied ? colors.accent : colors.white} />
                  {isCopied && <Text style={styles.copiedText}>Copied</Text>}
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.profileAvatar}>
              <Text style={styles.avatarText}>{userInitial}</Text>

              {/* QR Icon at bottom right of avatar */}
              <TouchableOpacity
                style={styles.qrIconContainer}
                onPress={() => router.push('/qr')}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="qrcode" size={20} color={colors.white} />
              </TouchableOpacity>
            </View>
          </View>
        </ImageBackground>

        <View style={styles.content}>

          {/* Payment Methods Section - Updated with More Options */}
          <View style={styles.paymentSection}>
            <Text style={styles.sectionTitle}>Payment Methods</Text>
            <View style={styles.paymentGrid}>

              {/* Bank Account - Navigates to bank-add */}
              <TouchableOpacity
                style={styles.paymentItem}
                onPress={() => router.push('/bank-add')}
                activeOpacity={0.7}
              >
                <View style={styles.paymentIconBg}>
                  <MaterialCommunityIcons name="bank" size={28} color={colors.primary} />
                </View>
                <Text style={styles.paymentLabel}>Bank Account</Text>
              </TouchableOpacity>

              {/* Credit Card - No Navigation */}
              <TouchableOpacity
                style={styles.paymentItem}
                onPress={() => handleOptionPress('Credit Card')}
                activeOpacity={0.7}
              >
                <View style={styles.paymentIconBg}>
                  <MaterialCommunityIcons name="credit-card" size={28} color={colors.primary} />
                </View>
                <Text style={styles.paymentLabel}>Credit Card</Text>
              </TouchableOpacity>

              {/* Debit Card - No Navigation */}
              <TouchableOpacity
                style={styles.paymentItem}
                onPress={() => handleOptionPress('Debit Card')}
                activeOpacity={0.7}
              >
                <View style={styles.paymentIconBg}>
                  <MaterialCommunityIcons name="card" size={28} color={colors.primary} />
                </View>
                <Text style={styles.paymentLabel}>Debit Card</Text>
              </TouchableOpacity>

              {/* GLB  Lite - No Navigation */}
              <TouchableOpacity
                style={styles.paymentItem}
                onPress={() => handleOptionPress('GLB  Lite')}
                activeOpacity={0.7}
              >
                <View style={styles.paymentIconBg}>
                  <MaterialCommunityIcons name="lightning-bolt" size={28} color={colors.primary} />
                </View>
                <Text style={styles.paymentLabel}>GLB  Lite</Text>
              </TouchableOpacity>

              {/* Net Banking - No Navigation */}
              <TouchableOpacity
                style={styles.paymentItem}
                onPress={() => handleOptionPress('Net Banking')}
                activeOpacity={0.7}
              >
                <View style={styles.paymentIconBg}>
                  <MaterialCommunityIcons name="bank-transfer" size={28} color={colors.primary} />
                </View>
                <Text style={styles.paymentLabel}>Net Banking</Text>
              </TouchableOpacity>

              {/* Wallet - No Navigation */}
              <TouchableOpacity
                style={styles.paymentItem}
                onPress={() => handleOptionPress('Wallet')}
                activeOpacity={0.7}
              >
                <View style={styles.paymentIconBg}>
                  <MaterialCommunityIcons name="wallet" size={28} color={colors.primary} />
                </View>
                <Text style={styles.paymentLabel}>Wallet</Text>
              </TouchableOpacity>

            </View>
          </View>

          {/* Options List */}
          <View style={styles.listContainer}>
            {[
              {
                icon: 'qrcode',
                label: 'Your QR code',
                sub: 'Use to receive money from any GLB  app',
                route: '/qr',
                action: 'navigate'
              },
              {
                icon: 'autorenew',
                label: 'Autopay',
                sub: 'No pending requests',
                route: null,
                action: 'alert'
              },
              {
                icon: 'cog-outline',
                label: 'Settings',
                route: null,
                action: 'alert'
              },
              {
                icon: 'bell-outline',
                label: 'Notifications',
                sub: 'Manage your alerts',
                route: null,
                action: 'alert'
              },
              {
                icon: 'lock-reset',
                label: 'Change Password',
                sub: 'Update your login password',
                route: '/change-password',
                action: 'navigate'
              },
              {
                icon: 'dialpad',
                label: 'Change MPIN',
                sub: 'Update your 4-digit UPI PIN',
                route: '/change-mpin',
                action: 'navigate'
              },
              {
                icon: 'shield-check-outline',
                label: 'Security',
                sub: '2FA, PIN, Biometrics',
                route: null,
                action: 'alert'
              }
            ].map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.listItem}
                onPress={() => {
                  if (item.action === 'navigate' && item.route) {
                    router.push(item.route);
                  } else {
                    handleOptionPress(item.label);
                  }
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name={item.icon} size={23} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 15 }}>
                  <Text style={styles.itemLabel}>{item.label}</Text>
                  {item.sub && <Text style={styles.itemSub}>{item.sub}</Text>}
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="logout" size={22} color={colors.danger} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  headerBg: { backgroundColor: colors.deep, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, overflow: 'hidden', width: width, height: 210, justifyContent: 'center' },
  headerOverlay: { flexDirection: 'row', alignItems: 'center', padding: spacing.xl, marginTop: 30 },

  userName: { fontSize: fontSizes.display, fontWeight: '700', color: colors.white},

  upiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 5,
  },
  upiId: { flexShrink: 1, fontSize: fontSizes.body, fontWeight: '600', color: colors.lavender},
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.sm,
    padding: 2,
  },
  copiedText: {
    fontSize: fontSizes.caption,
    color: colors.accent,
    fontWeight: 'bold',
    marginLeft: 3,
  },

  profileAvatar: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    borderWidth: 2,
    borderColor: colors.white,
    position: 'relative'
  },
  avatarText: {
    color: colors.deep,
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false
  },

  qrIconContainer: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: colors.primary,
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },

  content: { padding: spacing.lg},

  paymentSection: {
     shadowColor: colors.shadow,
     shadowOpacity: 0.06,
     shadowRadius: 10,
     elevation: 2,
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.line
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: fontSizes.lead,
    marginBottom: 15,
    color: colors.deep
  },
  paymentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  paymentItem: {
    alignItems: 'center',
    width: '30%',
    marginBottom: 15,
  },
  paymentIconBg: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.lilac,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.line
  },
  paymentLabel: {
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
    color: colors.ink
  },

  listContainer: {
     shadowColor: colors.shadow,
     shadowOpacity: 0.06,
     shadowRadius: 10,
     elevation: 2,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: colors.line
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line
  },

  itemLabel: {
    fontWeight: '600',
    fontSize: fontSizes.medium,
    color: colors.deep
  },
  itemSub: {
    fontSize: fontSizes.small,
    color: colors.muted,
    marginTop: 2
  },

  // Logout Button Styles
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blush,
    borderWidth: 1,
    borderColor: colors.blush,
    paddingVertical: 14,
    borderRadius: 15,
    marginTop: spacing.xl,
    marginBottom: 30,
  },
  logoutText: {
    color: colors.danger,
    fontWeight: 'bold',
    fontSize: fontSizes.input,
    marginLeft: spacing.sm,
  },
});

export default Profile;