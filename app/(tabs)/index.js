import ServiceGrid from '../../components/ServiceGrid';
import { colors, spacing, radius, fontSizes } from '../../constants/theme';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, ImageBackground, TextInput, Alert, Linking } from 'react-native';
import { MaterialCommunityIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const avatarColors = colors.avatars;

const GLBPayClone = () => {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [balance, setBalance] = useState('₹ 24,500');
  const [transactions, setTransactions] = useState([]);
  const [isLoadingTxn, setIsLoadingTxn] = useState(true);

  // LOGGED-IN USER INITIAL STATE (Default 'S')
  const [userInitial, setUserInitial] = useState('S');

  const [upiLabel, setUpiLabel] = useState('Loading...');

  useFocusEffect(React.useCallback(() => {
    let active = true;
    setUpiLabel('Loading...');

    const fetchUpiId = async () => {
      const token = await SecureStore.getItemAsync('user_token');
      if (!token || !active) return 'Unavailable';

      const response = await fetch('https://glbpay-master.onrender.com/api/app/get-all-active-upi', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 404) return 'No active UPI ID';
      if (!response.ok) return 'Unavailable';

      const { data } = await response.json();
      if (!Array.isArray(data)) return 'Unavailable';

      for (const account of data) {
        if (!Array.isArray(account?.upiIds)) continue;
        const id = account.upiIds.find(value => typeof value === 'string' && value.trim());
        if (id) return id.trim();
      }
      return 'No active UPI ID';
    };

    fetchUpiId()
      .catch(() => 'Unavailable')
      .then(label => {
        if (active) setUpiLabel(label);
      });

    return () => { active = false; };
  }, []));

  // FETCH CONSUMER PROFILE API LOGIC
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = await SecureStore.getItemAsync('user_token');

        if (token) {
          const response = await fetch('https://glbpay-master.onrender.com/api/app/consumer-profile', {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const result = await response.json();

          // Extract user name safely from API response
          const userName = result?.data?.name || result?.name || result?.user?.name || result?.data?.fullName || '';

          if (userName) {
            setUserInitial(userName.trim().charAt(0).toUpperCase());
          }
        }
      } catch (error) {
        console.error('Error fetching consumer profile:', error);
      }
    };

    fetchUserProfile();
  }, []);

  // Fetch Recent Transactions from API
  useEffect(() => {
    const fetchRecentTransactions = async () => {
      try {
        const token = await SecureStore.getItemAsync('user_token');

        const response = await fetch('https://glbpay-master.onrender.com/api/app/recent-txn', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          }
        });

        const result = await response.json();

        if (result && result.data) {
          setTransactions(result.data);
        }
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setIsLoadingTxn(false);
      }
    };

    fetchRecentTransactions();
  }, []);

  // Get recent people
  const getRecentPeople = () => {
    const people = [];

    transactions.forEach(txn => {
      const name = txn.name.toUpperCase() || 'User';
      people.push({ name: name });
    });

    return people;
  };

  const recentPeople = getRecentPeople();

  // Redirect to balance
  const checkBalance = () => {
    router.push('/money');
  };

  // Check CIBIL Score
  const checkCIBIL = () => {
    Alert.alert(
      'External Website Notice',
      'You are being redirected to a third-party website (TransUnion CIBIL). GLB Pay holds no responsibility or liability for the content, security, or privacy practices of external platforms.\n\nDo you wish to proceed?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Proceed',
          style: 'default',
          onPress: async () => {
            const url = 'https://www.cibil.com/freecibilscore';
            try {
              const supported = await Linking.canOpenURL(url);
              if (supported) {
                await Linking.openURL(url);
              } else {
                Alert.alert('Error', 'Unable to open the website link.');
              }
            } catch (error) {
              Alert.alert('Error', 'Something went wrong while redirecting.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // Check Transaction History
  const checkTransactionHistory = () => {
    router.push('/money');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        <View style={styles.hero}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={21} color={colors.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Pay anyone on UPI"
            placeholderTextColor={colors.muted}
            value={searchText}
            onChangeText={(text) => setSearchText(text)}
          />
          {/* Profile Badge displaying logged-in user initial perfectly centered */}
          <TouchableOpacity style={styles.profileBadge} onPress={() => router.push('/profile')}>
            <Text style={styles.profileBadgeText}>{userInitial}</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions Cards */}
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity style={styles.quickActionCard} onPress={checkBalance}>
            <View style={styles.quickActionIcon}>
              <Ionicons name="wallet-outline" size={28} color={colors.accent} />
            </View>
            <Text style={styles.quickActionTitle}>Check Balance</Text>
            <Text style={styles.quickActionSub}>View balance</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={checkCIBIL}>
            <View style={styles.quickActionIcon}>
              <Ionicons name="shield-checkmark-outline" size={28} color={colors.accent} />
            </View>
            <Text style={styles.quickActionTitle}>CIBIL Score</Text>
            <Text style={styles.quickActionSub}>Free check</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={checkTransactionHistory}>
            <View style={styles.quickActionIcon}>
              <Ionicons name="time-outline" size={28} color={colors.accent} />
            </View>
            <Text style={styles.quickActionTitle}>History</Text>
            <Text style={styles.quickActionSub}>Transactions</Text>
          </TouchableOpacity>
        </View>

        </View>
        {/* Action Row */}
        <View style={styles.actionRow}>
          {[
            { icon: 'qrcode-scan', label: 'Scan any\nQR code', route: '/scan-qr' },
            { icon: 'bank-transfer', label: 'Pay\nwith upi', route: '/pay-with-upi' },
            { icon: 'bank', label: 'Bank\ntransfer', route: '/bank-transfer' },
            { icon: 'cellphone', label: 'Mobile\nrecharge', route: '/mobile-recharge' }
          ].map((item, i) => (
            <TouchableOpacity
              key={i}
              style={styles.actionItem}
              onPress={() => router.push(item.route)}
            >
              <View style={styles.actionIconBg}>
                <MaterialCommunityIcons name={item.icon} size={29} color={colors.primary} />
              </View>
              <Text style={styles.actionLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Promo Section */}
        <View style={styles.promoWrapper}>
          <ImageBackground
            source={require('../../assets/glb_pay_bg.png')}
            style={styles.promoContainer}
            imageStyle={{ borderRadius: radius.lg }}
          >
            <View style={styles.overlay}>
              <TouchableOpacity style={styles.promoButton} onPress={() => router.push('/service/pocket')}>
                <Text style={{ color: colors.deep, fontWeight: '800', fontSize: 15 }}>Set up Pocket Money</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.primary} style={{ marginLeft: 5 }} />
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>

        {/* Info Cards */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll} contentContainerStyle={styles.horizontalContent}>
          <TouchableOpacity onPress={() => router.push('/qr')} style={styles.infoCard}>
            <MaterialCommunityIcons name="qrcode" size={28} color={colors.primary} />
            <Text style={styles.cardText}>My QR</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoCard} onPress={() => router.push('/qr')}>
            <FontAwesome5 name="shield-alt" size={28} color={colors.primary} />
            <View>
              <Text style={styles.cardText}>UPI ID</Text>
              <Text style={styles.subText}>{upiLabel}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoCard} onPress={() => router.push('/service/rewards')}>
            <MaterialCommunityIcons name="trophy" size={28} color={colors.primary} />
            <Text style={styles.cardText}>Rewards</Text>
          </TouchableOpacity>
        </ScrollView>

        <ServiceGrid />

        <Text style={styles.sectionHeader}>Recent</Text>

        {/* Live API Recent People Grid */}
        <View style={styles.peopleGrid}>
          {isLoadingTxn ? (
            <Text style={{ marginHorizontal: 20, fontSize: 14, color: colors.muted, fontWeight: '700' }}> Loading recents...</Text>
          ) : recentPeople.length === 0 ? (
            <Text style={{ marginHorizontal: 20, fontSize: 14, color: colors.muted, fontWeight: '700' }}>No recent users found.</Text>
          ) : (
            recentPeople.map((person, index) => {
              const displayName = person.name.length > 10 ? `${person.name.substring(0, 8)}...` : person.name;
              const firstLetter = person.name.trim().charAt(0).toUpperCase() || 'U';

              return (
                <TouchableOpacity key={index} style={styles.personItem} onPress={() => router.push('/service/contact')}>
                  <View style={[styles.avatar, { backgroundColor: avatarColors[index % avatarColors.length] }]}>
                    <Text style={styles.avatarText}>{firstLetter}</Text>
                  </View>
                  <Text style={styles.nameText}>{displayName}</Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Extra Space at Bottom */}
        <View style={styles.bottomSpacer} />

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  scrollContent: { paddingBottom: spacing.xxl },
  hero: {
    paddingTop: 48, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl,
    backgroundColor: colors.deep, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl,
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white,
    paddingLeft: spacing.lg, paddingRight: spacing.sm, borderRadius: radius.pill, minHeight: 54,
  },
  searchInput: { flex: 1, marginLeft: spacing.sm, fontSize: fontSizes.medium, color: colors.ink },
  profileBadge: {
    width: 38, height: 38, borderRadius: radius.pill, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  profileBadgeText: { color: colors.deep, fontWeight: '800', fontSize: fontSizes.lead },
  quickActionsContainer: { flexDirection: 'row', marginTop: spacing.xl, gap: spacing.sm },
  quickActionCard: {
    flex: 1, alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xxs,
    backgroundColor: colors.primary, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glass,
  },
  quickActionIcon: { marginBottom: spacing.sm },
  quickActionTitle: { fontSize: fontSizes.caption, fontWeight: '700', color: colors.white, textAlign: 'center' },
  quickActionSub: { fontSize: fontSizes.micro, color: colors.lavender, textAlign: 'center', marginTop: spacing.xs },
  actionRow: { flexDirection: 'row', marginHorizontal: spacing.sm, marginVertical: spacing.xxl },
  actionItem: { flex: 1, alignItems: 'center' },
  actionIconBg: {
    width: 56, height: 56, backgroundColor: colors.lilac, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  actionLabel: { textAlign: 'center', marginTop: spacing.sm, fontSize: fontSizes.small, fontWeight: '600', color: colors.ink },
  promoWrapper: { marginHorizontal: spacing.lg, borderRadius: radius.lg, overflow: 'hidden' },
  promoContainer: { height: 158 },
  overlay: { flex: 1, padding: spacing.lg, justifyContent: 'flex-end' },
  promoButton: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.pill, alignSelf: 'flex-start',
  },
  horizontalScroll: { marginTop: spacing.xl },
  horizontalContent: { paddingHorizontal: spacing.lg, gap: spacing.md },
  infoCard: {
    backgroundColor: colors.paper, flexDirection: 'row', alignItems: 'center', padding: spacing.lg,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.line,
  },
  cardText: { fontSize: fontSizes.body, fontWeight: '700', marginLeft: spacing.md, color: colors.primary },
  subText: { fontSize: fontSizes.caption, color: colors.muted, marginLeft: spacing.md, marginTop: spacing.xs },
  sectionHeader: { fontSize: fontSizes.heading, marginHorizontal: spacing.xl, marginTop: spacing.xxl, fontWeight: '700', color: colors.deep },
  peopleGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.sm, marginTop: spacing.lg },
  personItem: { width: '25%', alignItems: 'center', marginBottom: spacing.xl },
  avatar: { width: 52, height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: fontSizes.heading, fontWeight: '700', color: colors.white },
  nameText: { marginTop: spacing.sm, fontSize: fontSizes.caption, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  bottomSpacer: { height: spacing.xl },
});

export default GLBPayClone;
