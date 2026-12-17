import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, ImageBackground, TextInput, Alert, Linking } from 'react-native';
import { MaterialCommunityIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const avatarColors = ['#F44336', '#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', '#009688', '#FF9800', '#795548', '#607D8B'];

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

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={26} color="#000" />
          <TextInput
            style={styles.searchInput}
            placeholder="Pay anyone on UPI"
            placeholderTextColor="#000"
            value={searchText}
            onChangeText={(text) => setSearchText(text)}
          />
          {/* Profile Badge displaying logged-in user initial perfectly centered */}
          <TouchableOpacity style={styles.profileBadge} onPress={() => router.push('/profile')}>
            <Text style={styles.profileBadgeText}>{userInitial}</Text>
          </TouchableOpacity>
        </View>

        {/* Promo Section */}
        <View style={styles.promoWrapper}>
          <ImageBackground
            source={require('../../assets/glb_pay_bg.png')}
            style={styles.promoContainer}
            imageStyle={{ borderRadius: 18 }}
          >
            <View style={styles.overlay}>
              <TouchableOpacity style={styles.promoButton}>
                <Text style={{ color: '#000', fontWeight: '800', fontSize: 15 }}>Set up Pocket Money</Text>
                <Ionicons name="arrow-forward" size={18} color="#000" style={{ marginLeft: 5 }} />
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>

        {/* Quick Actions Cards */}
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity style={styles.quickActionCard} onPress={checkBalance}>
            <View style={styles.quickActionIcon}>
              <Ionicons name="wallet-outline" size={28} color="#1C3383" />
            </View>
            <Text style={styles.quickActionTitle}>Check Balance</Text>
            <Text style={styles.quickActionSub}>View balance</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={checkCIBIL}>
            <View style={styles.quickActionIcon}>
              <Ionicons name="shield-checkmark-outline" size={28} color="#1C3383" />
            </View>
            <Text style={styles.quickActionTitle}>CIBIL Score</Text>
            <Text style={styles.quickActionSub}>Free check</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickActionCard} onPress={checkTransactionHistory}>
            <View style={styles.quickActionIcon}>
              <Ionicons name="time-outline" size={28} color="#1C3383" />
            </View>
            <Text style={styles.quickActionTitle}>History</Text>
            <Text style={styles.quickActionSub}>Transactions</Text>
          </TouchableOpacity>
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
                <MaterialCommunityIcons name={item.icon} size={32} color="#000" />
              </View>
              <Text style={styles.actionLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Info Cards */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll} contentContainerStyle={styles.horizontalContent}>
          <TouchableOpacity onPress={() => router.push('/qr')} style={styles.infoCard}>
            <MaterialCommunityIcons name="qrcode" size={28} color="#000" />
            <Text style={styles.cardText}>My QR</Text>
          </TouchableOpacity>
          <View style={styles.infoCard}>
            <FontAwesome5 name="shield-alt" size={28} color="#000" />
            <View>
              <Text style={styles.cardText}>UPI ID</Text>
              <Text style={styles.subText}>{upiLabel}</Text>
            </View>
          </View>
          <View style={styles.infoCard}>
            <MaterialCommunityIcons name="trophy" size={28} color="#000" />
            <Text style={styles.cardText}>Rewards</Text>
          </View>
        </ScrollView>

        <Text style={styles.sectionHeader}>Recent</Text>

        {/* Live API Recent People Grid */}
        <View style={styles.peopleGrid}>
          {isLoadingTxn ? (
            <Text style={{ marginHorizontal: 20, fontSize: 14, color: '#888', fontWeight: '700' }}> Loading recents...</Text>
          ) : recentPeople.length === 0 ? (
            <Text style={{ marginHorizontal: 20, fontSize: 14, color: '#888', fontWeight: '700' }}>No recent users found.</Text>
          ) : (
            recentPeople.map((person, index) => {
              const displayName = person.name.length > 10 ? `${person.name.substring(0, 8)}...` : person.name;
              const firstLetter = person.name.trim().charAt(0).toUpperCase() || 'U';

              return (
                <View key={index} style={styles.personItem}>
                  <View style={[styles.avatar, { backgroundColor: avatarColors[index % avatarColors.length] }]}>
                    <Text style={styles.avatarText}>{firstLetter}</Text>
                  </View>
                  <Text style={styles.nameText}>{displayName}</Text>
                </View>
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
  container: { flex: 1, backgroundColor: '#E9EEFB' },
  scrollContent: { paddingBottom: 30 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginHorizontal: 20,
    paddingHorizontal: 15,
    borderRadius: 35,
    marginTop: 60,
    height: 65
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 18,
    fontWeight: '700',
    color: '#000'
  },
  profileBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#5E35B1',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  profileBadgeText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 18,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  promoWrapper: {
    marginHorizontal: 20,
    marginVertical: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  promoContainer: {
    height: 160
  },
  overlay: {
    flex: 1,
    padding: 20,
    justifyContent: 'flex-end'
  },
  promoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  quickActionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    width: '31%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(28, 51, 131, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickActionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
  },
  quickActionSub: {
    fontSize: 9,
    color: '#888',
    textAlign: 'center',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingHorizontal: 5,
  },
  actionIconBg: {
    width: 65,
    height: 65,
    backgroundColor: '#D1E4FF',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  actionLabel: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 14,
    fontWeight: '700',
    color: '#000'
  },
  horizontalScroll: {
    marginVertical: 10
  },
  horizontalContent: {
    paddingHorizontal: 15
  },
  infoCard: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 30,
    borderRadius: 35,
    marginRight: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  cardText: {
    fontSize: 16,
    fontWeight: '800',
    marginLeft: 12,
    color: '#000'
  },
  subText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
    marginLeft: 12,
    marginTop: 2
  },
  sectionHeader: {
    fontSize: 20,
    marginHorizontal: 20,
    marginTop: 15,
    fontWeight: '900',
    color: '#000'
  },
  peopleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    marginTop: 15
  },
  personItem: {
    width: '25%',
    alignItems: 'center',
    marginBottom: 20
  },
  avatar: {
    width: 65,
    height: 65,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  nameText: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center'
  },
  bottomSpacer: {
    height: 20,
  }
});

export default GLBPayClone;