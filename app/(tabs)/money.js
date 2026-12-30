import TransactionReceipt from '../../components/TransactionReceipt';
import { money } from '../../services/history';
import { loadSavingsAccounts } from '../../services/savingsAccounts';
import PinModal from '../../components/PinModal';
import CardView from '../../components/CardView';
import useDebitCards from '../../hooks/useDebitCards';
import { colors, spacing, radius, fontSizes } from '../../constants/theme';
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    ScrollView,
    ImageBackground,
    Dimensions,
    useWindowDimensions,
    ActivityIndicator,
    Alert,
    Image,
    TouchableOpacity,
    SafeAreaView,
    Modal,
    StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import * as ScreenCapture from 'expo-screen-capture';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import BalanceScreen from "../../components/BalanceScreen";

const { width, height } = Dimensions.get('window');

const Money = () => {
    const router = useRouter();
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [userProfile, setUserProfile] = useState(null);

    const { cards, state: cardState, openCard, retry: retryCards } = useDebitCards();
    const { width: screenWidth } = useWindowDimensions();

    // Dynamic Transaction History States
    const [selectedTxn, setSelectedTxn] = useState(null);
    const [query, setQuery] = useState('');
    const [txnError, setTxnError] = useState(false);
    const [transactions, setTransactions] = useState([]);
    const [loadingTxn, setLoadingTxn] = useState(false);
    const [showAllTxn, setShowAllTxn] = useState(false);
    const [dateFilter, setDateFilter] = useState('ALL');
    const [downloading, setDownloading] = useState(false);

    const [isPinActive, setIsPinActive] = useState(false);
    const [pin, setPin] = useState('');
    const pinLength = 4;
    const [activeAccountForBalance, setActiveAccountForBalance] = useState(null);

    // Processing & Balance Custom Overlays
    const [isProcessing, setIsProcessing] = useState(false);
    const [fetchedBalance, setFetchedBalance] = useState(null);
    const [showBalanceModal, setShowBalanceModal] = useState(false);

    useEffect(() => {
        fetchUserProfile();
    }, []);

    // SCREENSHOT & PREVENT RECORDING SECURITY HOOK
    useEffect(() => {
        const checkSecurityToggles = async () => {
            if (isPinActive || isProcessing || showBalanceModal) {
                await ScreenCapture.preventScreenCaptureAsync();
            } else {
                await ScreenCapture.allowScreenCaptureAsync();
            }
        };

        checkSecurityToggles();

        return () => {
            ScreenCapture.allowScreenCaptureAsync().catch(() => { });
        };
    }, [isPinActive, isProcessing, showBalanceModal]);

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
                const userData = result?.data || result?.user || result || {};
                setUserProfile(userData);
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const [accountError, setAccountError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useFocusEffect(React.useCallback(() => {
        let active = true;
        setLoading(true);
        setAccountError(false);
        SecureStore.getItemAsync('user_token')
            .then(token => loadSavingsAccounts(token))
            .then(data => { if (active) setAccounts(data); })
            .catch(() => { if (active) setAccountError(true); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [attempt]));

    const fetchTransactions = async () => {
        try {
            setLoadingTxn(true);
            setTxnError(false);
            const token = await SecureStore.getItemAsync('user_token');

            const response = await fetch(`https://glbpay-master.onrender.com/api/app/all-txn`, {
                method: "GET",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const jsonResult = await response.json();

            if (response.status === 404) setTransactions([]);
            else if (response.ok && Array.isArray(jsonResult.data)) setTransactions(jsonResult.data);
            else throw new Error('History unavailable');
        } catch {
            setTransactions([]);
            setTxnError(true);
        } finally {
            setLoadingTxn(false);
        }
    };

    useFocusEffect(React.useCallback(() => {
        fetchTransactions();
    }, []));

    // 🔥 GET BASE64 LOGO - Fixed version
    const getBase64Logo = async () => {
        try {
            // Directly use require and read as base64
            const logoAsset = require('../../assets/icon.png');

            // For RN, we'll use a different approach - embed as data URI
            // Since we can't easily get base64 from require, we'll use a simple approach
            // Return empty string and use text-based logo instead
            return '';
        } catch (error) {
            console.error('Logo error:', error);
            return '';
        }
    };

    // 🔥 DOWNLOAD STATEMENT AS PDF
    const downloadStatement = async () => {
        if (transactions.length === 0) {
            Alert.alert('No Transactions', 'No transactions available to download.');
            return;
        }

        setDownloading(true);

        try {
            const userName = userProfile?.name || userProfile?.fullName || 'User';
            const userEmail = userProfile?.email || userProfile?.emailId || '';
            const userPhone = userProfile?.phone || userProfile?.mobile || '';
            const currentDate = new Date().toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });

            const period = dateFilter === 'ALL' ? 'All Transactions' :
                dateFilter === 'TODAY' ? 'Today' :
                    dateFilter === 'YESTERDAY' ? 'Yesterday' : 'Last 7 Days';
            const filterLabel = query.trim() ? period + ' · Search results only' : period;

            // Prepare transaction rows (IndusInd-style: Date | Particulars | Ref | Withdrawal | Deposit)
            let transactionRows = '';
            const filteredTxn = getFilteredTransactions();

            if (filteredTxn.length === 0) {
                transactionRows = `
                    <tr>
                        <td colspan="5" style="text-align:center;padding:24px;color:#999;font-size:13px;">
                            No transactions found for selected period
                        </td>
                    </tr>
                `;
            } else {
                filteredTxn.forEach((item) => {
                    const displayName = getTxnDisplayDetails(item).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                    const isCredit = item.type === 'CREDIT';
                    const date = item.date ? new Date(item.date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                    }) : '';
                    const refId = item.transactionId || item.id || '-';

                    transactionRows += `
                        <tr style="border-top: 1px solid #F0C4B6;">
                            <td style="padding: 8px 12px; font-size: 12px; color: #333; white-space: nowrap;">${date}</td>
                            <td style="padding: 8px 12px; font-size: 12px; color: #333;">${displayName}</td>
                            <td style="padding: 8px 12px; font-size: 12px; color: #777;">${refId}</td>
                            <td style="padding: 8px 12px; font-size: 12px; text-align: right; color: #333;">
                                ${!isCredit ? Number(item.amount || 0).toFixed(2) : '0.00'}
                            </td>
                            <td style="padding: 8px 12px; font-size: 12px; text-align: right; color: #333;">
                                ${isCredit ? Number(item.amount || 0).toFixed(2) : '0.00'}
                            </td>
                        </tr>
                    `;
                });
            }

            const htmlContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>GLB Payment Statement</title>
                    <style>
                        * { margin: 0; padding: 0; box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; }
                        body { background: #ffffff; color: #1a1a1a; }

                        .banner {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            padding: 28px 32px 20px;
                            background-color: #FBEAE4;
                        }
                        .banner-badge {
                            color: #fff;
                            background-color: #E15B3F;
                            padding: 14px 18px;
                            border-radius: 6px;
                        }
                        .banner-badge p:first-child { font-size: 11px; opacity: 0.9; margin: 0; }
                        .banner-badge p:last-child { font-size: 15px; font-weight: 700; margin: 2px 0 0; }
                        .banner-brand { text-align: right; }
                        .banner-brand h1 { font-size: 26px; font-weight: 800; color: #D94A2F; margin: 0; }
                        .banner-brand p { font-size: 11px; color: #888; margin: 2px 0 0; }

                        .subheader {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            padding: 22px 32px 18px;
                            background-color: #FBEAE4;
                        }
                        .subheader .holder-name { font-weight: 700; color: #1a1a1a; font-size: 14px; margin: 0; }
                        .subheader .holder-contact { font-size: 11px; color: #666; margin-top: 6px; }
                        .subheader .meta { text-align: right; font-size: 13px; }
                        .subheader .meta p { margin: 2px 0; }
                        .subheader .meta span.label { color: #888; }
                        .subheader .meta span.value { font-weight: 600; color: #1a1a1a; }

                        .body-wrap { padding: 22px 32px 32px; }
                        .section-title { font-size: 13px; font-weight: 700; color: #1a1a1a; margin-bottom: 8px; }

                        table.info-table, table.txn-table {
                            width: 100%;
                            border-collapse: collapse;
                            border: 1px solid #F0C4B6;
                            border-radius: 6px;
                            overflow: hidden;
                            margin-bottom: 22px;
                        }
                        table.info-table th, table.txn-table th {
                            background-color: #FBEAE4;
                            text-align: left;
                            font-size: 11px;
                            font-weight: 600;
                            color: #666;
                            padding: 8px 12px;
                        }
                        table.txn-table th:nth-last-child(-n+2) { text-align: right; }
                        table.info-table td { padding: 8px 12px; font-size: 12px; color: #333; }

                        .txn-meta-strip {
                            display: flex;
                            justify-content: space-between;
                            padding: 8px 12px;
                            font-size: 11px;
                            background-color: #FBEAE4;
                            border: 1px solid #F0C4B6;
                            border-bottom: none;
                            border-radius: 6px 6px 0 0;
                        }
                        .txn-meta-strip span.label { font-weight: 600; color: #555; }
                        .txn-meta-strip span.value { color: #666; }

                        .footer {
                            margin-top: 22px;
                            padding-top: 14px;
                            border-top: 1px solid #F0C4B6;
                        }
                        .footer p { font-size: 9px; color: #888; line-height: 1.5; margin: 3px 0; }
                        .footer .brand { color: #D94A2F; font-weight: 700; }

                        @media print {
                            body { background: #fff; }
                        }
                    </style>
                </head>
                <body>
                    <div class="banner">
                        <div class="banner-badge">
                            <p>Account Statement</p>
                            <p>${userProfile?.accountNumber || userProfile?.saving_number || ''}</p>
                        </div>
                        <div class="banner-brand">
                            <h1>GLB Payment</h1>
                            <p>Digital Banking</p>
                        </div>
                    </div>

                    <div class="subheader">
                        <div>
                            <p class="holder-name">${userName}</p>
                            <p class="holder-contact">Mob.No / Tel.: ${userPhone}&nbsp;&nbsp;&nbsp;Email: ${userEmail}</p>
                        </div>
                        <div class="meta">
                            <p><span class="label">Date: </span><span class="value">${currentDate}</span></p>
                            <p><span class="label">Filter: </span><span class="value">${filterLabel}</span></p>
                        </div>
                    </div>

                    <div class="body-wrap">
                        <p class="section-title">Customer Details</p>
                        <table class="info-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Holding Status</th>
                                    <th>Contact</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr style="border-top: 1px solid #F0C4B6;">
                                    <td>${userName}</td>
                                    <td>Primary Holder</td>
                                    <td>${userPhone}</td>
                                </tr>
                            </tbody>
                        </table>

                        <p class="section-title">Transaction History</p>
                        <div class="txn-meta-strip">
                            <span><span class="label">Statement Filter: </span><span class="value">${filterLabel}</span></span>
                            <span><span class="label">Total Transactions: </span><span class="value">${filteredTxn.length}</span></span>
                        </div>
                        <table class="txn-table" style="border-radius: 0 0 6px 6px;">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Particulars</th>
                                    <th>Txn Ref No</th>
                                    <th>Debit</th>
                                    <th>Credit</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${transactionRows}
                            </tbody>
                        </table>

                        <div class="footer">
                            <p>This is a computer generated statement and does not require signature. For any queries or details on our products &amp; services, write to us at "support@glbpay.com" or visit us at www.glbpay.com.</p>
                            <p>*Any discrepancies in this statement should be brought to the notice of the bank within seven days.</p>
                            <p>This statement was generated from <span class="brand">GLB Payment</span> on ${new Date().toLocaleString('en-IN')}.</p>
                        </div>
                    </div>
                </body>
                </html>
            `;

            const { uri } = await Print.printToFileAsync({
                html: htmlContent,
                base64: false,
            });

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Download Statement',
                    UTI: 'com.adobe.pdf',
                });
            } else {
                const downloadPath = `${FileSystem.documentDirectory}GLB_Pay_Statement_${Date.now()}.pdf`;
                await FileSystem.copyAsync({
                    from: uri,
                    to: downloadPath,
                });
                Alert.alert('Success', `Statement saved to:\n${downloadPath}`);
            }

        } catch (error) {
            console.error('Download error:', error);
            Alert.alert('Error', 'Failed to download statement. Please try again.');
        } finally {
            setDownloading(false);
        }
    };

    const getTxnDisplayDetails = (item) => {
        return item.name || item.desc || 'Transfer';
    };

    const formatTxnDate = (dateString) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    };

    const getFilteredTransactions = () => {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
        const yesterdayEnd = todayStart;
        const sevenDaysAgoStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();

        const search = query.trim().toLowerCase();
        return transactions.filter(item => {
            if (search && ![item.name, item.address, item.amount, item.type, item.transactionId || item.id]
                .some(value => String(value ?? '').toLowerCase().includes(search))) return false;
            if (!item.date) return false;
            const itemTime = new Date(item.date).getTime();

            if (dateFilter === 'TODAY') {
                return itemTime >= todayStart;
            } else if (dateFilter === 'YESTERDAY') {
                return itemTime >= yesterdayStart && itemTime < yesterdayEnd;
            } else if (dateFilter === '7_DAYS') {
                return itemTime >= sevenDaysAgoStart;
            }
            return true;
        });
    };

    const filteredTxnList = getFilteredTransactions();
    const visibleTransactions = showAllTxn ? filteredTxnList : filteredTxnList.slice(0, 10);

    const getLastFourDigits = (savingNumber) => {
        if (!savingNumber) return "XXXX";
        const numStr = savingNumber.toString();
        return numStr.slice(-4);
    };

    const handleKeyPress = (num) => {
        if (pin.length < pinLength) {
            setPin((currentPin) => currentPin + num);
        }
    };

    const handleBackspace = () => {
        setPin((currentPin) => currentPin.slice(0, -1));
    };

    const triggerCheckBalance = (account) => {
        if (isProcessing) return;

        setActiveAccountForBalance(account);
        setPin('');
        setFetchedBalance(null);
        setIsPinActive(true);
    };

    const handleSubmitPin = async () => {
        if (pin.length !== pinLength) {
            Alert.alert('Required', `Please enter your ${pinLength}-digit UPI PIN`);
            return;
        }
        if (!activeAccountForBalance || isProcessing) return;

        setIsPinActive(false);
        setIsProcessing(true);
        try {
            const token = await SecureStore.getItemAsync('user_token');
            if (!token) {
                throw new Error('Please log in again to view your account balance.');
            }

            const pinResponse = await fetch('https://glbpay-master.onrender.com/api/app/account-balance', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    accountNumber: activeAccountForBalance.saving_number,
                    upiPin: pin,
                }),
            });
            const pinResult = await pinResponse.json();
            if (!pinResponse.ok) {
                throw new Error(pinResult?.msg || 'UPI PIN verification failed.');
            }

            const accountsResponse = await fetch('https://glbpay-master.onrender.com/api/home/my-accounts', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            const accountsResult = await accountsResponse.json();

            if (!accountsResponse.ok) {
                throw new Error(accountsResult?.msg || 'Unable to load your accounts.');
            }

            if (!Array.isArray(accountsResult?.data)) {
                throw new Error('The accounts response did not include account data.');
            }

            const matchingAccount = accountsResult.data.find(
                (item) => String(item?.saving_number) === String(activeAccountForBalance?.saving_number)
            );

            if (!matchingAccount) {
                throw new Error('The selected account was not found in your account list.');
            }

            // The opening deposit does not change when a debit posts.
            const balanceValue = String(pinResult.data?.saving_number) === String(matchingAccount.saving_number)
                ? pinResult.data?.balance : undefined;
            const balance = Number(balanceValue);
            if (balanceValue === null || balanceValue === undefined ||
                balanceValue === '' || !Number.isFinite(balance)) {
                throw new Error('A valid balance was not returned for this account.');
            }

            setFetchedBalance(balance);
            setShowBalanceModal(true);
        } catch (error) {
            console.error('Error verifying PIN or fetching account balance:', error);
            Alert.alert('Balance unavailable', error.message || 'Unable to verify your PIN or load your balance.');
        } finally {
            setPin('');
            setIsProcessing(false);
        }
    };

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.paper} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: spacing.xl }}
        >
          <ImageBackground
            source={require("../../assets/glb_pay_profile.png")}
            style={styles.headerBg}
            imageStyle={{ opacity: 0.1, resizeMode: "stretch" }}
          >
            <View style={styles.logoHeaderContainer}>
              <Image
                source={require("../../assets/icon.png")}
                style={styles.headerLogo}
              />
              <Text style={styles.headerTitle}>Money</Text>
            </View>
          </ImageBackground>

          <View style={styles.content}>
            {/* Dynamic Bank Accounts Section */}
            <View style={styles.section}>
              {loading ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.loadingText}>Fetching accounts...</Text>
                </View>
              ) : accountError ? (
                <TouchableOpacity style={styles.emptyContainer} accessibilityRole="button"
                  onPress={() => setAttempt(value => value + 1)}>
                  <Text style={styles.emptyText}>Unable to load accounts</Text>
                  <Text style={styles.checkBalance}>Try again</Text>
                </TouchableOpacity>
              ) : accounts.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No savings account linked to this membership.</Text>
                </View>
              ) : (
                accounts.map((bank, index) => (
                  <View key={bank._id || index} style={styles.bankItem}>
                    <Image
                      source={require("../../assets/icon.png")}
                      style={styles.bankLogoImage}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bankName}>
                        GLB Payment ••••{getLastFourDigits(bank.saving_number)}
                      </Text>
                      <Text style={styles.accountType}>Savings account</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => bank.isUpiActive
                        ? triggerCheckBalance(bank)
                        : router.push('/bank-add?activate=1')}
                      disabled={isProcessing}
                    >
                      <Text style={styles.checkBalance}>{bank.isUpiActive ? 'Check balance' : 'Activate UPI'}</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>

            {cardState === 'error' && (
              <TouchableOpacity accessibilityRole="button" onPress={retryCards}
                style={styles.section}>
                <Text style={styles.accountType}>Unable to load cards. Tap to retry.</Text>
              </TouchableOpacity>
            )}
            {cards.length > 0 && (
              <View style={{ marginBottom: spacing.xl }}>
                <View style={styles.historyHeader}>
                  <Text style={styles.bankName}>My Cards</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: spacing.md }}>
                  {cards.map(card => (
                    <TouchableOpacity key={card.id} accessibilityRole="button"
                      accessibilityLabel={`Debit card ending ${card.last4}, ${card.status}, account ending ${card.accountLast4}`}
                      style={{ width: Math.min(400, screenWidth - (cards.length > 1 ? 56 : 32)) }}
                      onPress={() => openCard(card)}>
                      <CardView card={card} />
                      <Text style={styles.accountType}>Savings account •••• {card.accountLast4}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <TouchableOpacity accessibilityRole="button" style={styles.section} onPress={() => router.push('/bank-receipts')}>
              <Text style={styles.bankName}>Other bank receipts  ›</Text>
            </TouchableOpacity>
            {/* Transaction History Section */}
            <View style={styles.historySection}>
              <View style={styles.historyHeader}>
                <Text style={styles.sectionTitle}>Transaction history</Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.md,
                  }}
                >
                  {filteredTxnList.length > 0 && (
                    <TouchableOpacity
                      onPress={downloadStatement}
                      disabled={downloading}
                      style={styles.downloadBtn}
                    >
                      {downloading ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <>
                          <Ionicons
                            name="download-outline"
                            size={18}
                            color={colors.primary}
                          />
                          <Text style={styles.downloadBtnText}>PDF</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                  {filteredTxnList.length > 10 && (
                    <TouchableOpacity
                      onPress={() => setShowAllTxn(!showAllTxn)}
                    >
                      <Text style={styles.seeAll}>
                        {showAllTxn ? "See less ^" : `See all >`}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.search}>
                <Ionicons name="search-outline" color={colors.muted} size={18} />
                <TextInput style={{ flex: 1, color: colors.ink, paddingVertical: 10 }}
                  accessibilityLabel="Search transactions" placeholder="Name, amount or transaction ID"
                  placeholderTextColor={colors.hint} value={query} autoCorrect={false}
                  onChangeText={value => { setQuery(value); setShowAllTxn(false); }} />
                {!!query && <TouchableOpacity accessibilityLabel="Clear search" hitSlop={10} onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={20} color={colors.muted} />
                </TouchableOpacity>}
              </View>
              {/* Date Filter Tabs Container */}
              <View style={styles.filterContainer}>
                {["ALL", "TODAY", "YESTERDAY", "7_DAYS"].map((filterType) => (
                  <TouchableOpacity
                    key={filterType}
                    style={[
                      styles.filterTab,
                      dateFilter === filterType && styles.activeFilterTab,
                    ]}
                    onPress={() => setDateFilter(filterType)}
                  >
                    <Text
                      style={[
                        styles.filterTabText,
                        dateFilter === filterType && styles.activeFilterTabText,
                      ]}
                    >
                      {filterType === "7_DAYS"
                        ? "7 Days"
                        : filterType.charAt(0) +
                          filterType.slice(1).toLowerCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {loadingTxn ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.loadingText}>Loading statements...</Text>
                </View>
              ) : txnError ? (
                <TouchableOpacity onPress={fetchTransactions} style={styles.emptyContainer}>
                  <Text style={styles.seeAll}>Could not load history. Tap to retry.</Text>
                </TouchableOpacity>
              ) : visibleTransactions.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    No matching transactions
                  </Text>
                </View>
              ) : (
                visibleTransactions.map((item, index) => {
                  const displayName = getTxnDisplayDetails(item);
                  const isCredit = item.type === "CREDIT";
                  return (
                    <TouchableOpacity
                      key={item.id || index}
                      style={styles.historyItem}
                      accessibilityRole="button"
                      onPress={() => setSelectedTxn(item)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.avatar,
                          { backgroundColor: isCredit ? colors.success : colors.primary },
                        ]}
                      >
                        <Text
                          style={{
                            color: colors.white,
                            fontWeight: "bold",
                            fontSize: fontSizes.input,
                          }}
                        >
                          {displayName ? displayName[0].toUpperCase() : "T"}
                        </Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: 15 }}>
                        <Text style={styles.historyName} numberOfLines={1}>
                          {displayName}
                        </Text>
                        <Text style={styles.historyDate} numberOfLines={2}>
                          {item.notSent ? "UPI not sent" : isCredit ? "Received" : "Debited"} · {formatTxnDate(item.date)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.historyAmount,
                          { color: isCredit ? colors.success : colors.primary },
                        ]}
                      >
                        {isCredit ? "+" : "−"}{money(item.amount)}
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.hint} />
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </View>
        </ScrollView>

        {selectedTxn && <TransactionReceipt item={selectedTxn} onClose={() => setSelectedTxn(null)}
          onRepeat={route => { setSelectedTxn(null); router.push(route); }} />}

        {/* UPI PIN confirmation is required only in the mobile app. */}
        <PinModal
          visible={isPinActive}
          lastFour={getLastFourDigits(activeAccountForBalance?.saving_number)}
          pinLength={pinLength}
          entered={pin.length}
          onClose={() => {
            setIsPinActive(false);
            setPin("");
          }}
          onDigit={handleKeyPress}
          onBackspace={handleBackspace}
          onSubmit={handleSubmitPin}
        />

        {/* --- CLEAN PRODUCTION LOADER --- */}
        <Modal visible={isProcessing} transparent={true} animationType="fade">
          <View style={styles.processingOverlay}>
            <View style={styles.cleanProcessingCard}>
              <ActivityIndicator
                size="large"
                color="#1C3383"
                style={{ marginBottom: 18 }}
              />
              <Text style={styles.processingTitle}>
                Verifying PIN & Fetching Balance
              </Text>
              <Text style={styles.processingSubtitle}>
                Checking your PIN and loading account details...
              </Text>
            </View>
          </View>
        </Modal>

        {/* --- SECURE BALANCE DISPLAY OVERLAY --- */}
        <BalanceScreen
          visible={showBalanceModal}
          balance={fetchedBalance}
          lastFour={getLastFourDigits(activeAccountForBalance?.saving_number)}
          onClose={() => setShowBalanceModal(false)}
        />
      </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.paper },
    headerBg: { backgroundColor: colors.deep, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, overflow: 'hidden', width: width, height: 138, justifyContent: 'flex-end', padding: spacing.xl },
    logoHeaderContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    headerLogo: { backgroundColor: colors.white, width: 40, height: 40, borderRadius: radius.md, marginRight: spacing.md, resizeMode: 'contain' },
    headerTitle: { fontSize: fontSizes.title, fontWeight: '700', color: colors.white},
    content: { paddingHorizontal: spacing.lg, marginTop: spacing.lg},

    section: { paddingBottom: 0, shadowColor: colors.shadow, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2, backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.xl, borderWidth: 1, borderColor: colors.line},
    historySection: { shadowColor: colors.shadow, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2, backgroundColor: colors.white, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line},

    bankItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
    bankLogoImage: { width: 50, height: 50, borderRadius: 25, marginRight: 15, resizeMode: 'contain', borderWidth: 1, borderColor: colors.line },
    bankName: { color: colors.deep, fontWeight: '800', fontSize: fontSizes.input},
    accountType: { color: colors.muted, fontSize: fontSizes.small, marginTop: spacing.xs },
    checkBalance: { color: colors.primary, fontSize: fontSizes.small, fontWeight: '700' },

    historyHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    sectionTitle: { color: colors.deep, fontSize: fontSizes.lead, fontWeight: '800' },
    seeAll: { color: colors.primary, fontWeight: '700', fontSize: fontSizes.input },

    downloadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.peach,
        paddingHorizontal: spacing.md,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.peach,
        gap: spacing.xs
    },
    downloadBtnText: {
        color: colors.primary,
        fontWeight: '700',
        fontSize: fontSizes.caption
    },

    filterContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xl, backgroundColor: colors.line, borderRadius: 10, padding: spacing.xs },
    filterTab: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: 8 },
    activeFilterTab: { borderRadius: radius.pill, backgroundColor: colors.primary, elevation: 2, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
    filterTabText: { fontSize: fontSizes.small, fontWeight: '600', color: colors.muted },
    activeFilterTabText: { color: colors.white, fontWeight: '700' },

    search: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, minHeight: 44,
        backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 12, marginBottom: 12 },
    historyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        paddingBottom: 10,
        paddingHorizontal: 5,
        borderRadius: 8,
    },
    avatar: { width: 45, height: 45, borderRadius: 22.5, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
    historyName: { color: colors.ink, fontWeight: '700', fontSize: fontSizes.body},
    historyDate: { color: colors.muted, fontSize: fontSizes.caption, marginTop: 2 },
    historyAmount: { fontWeight: '800', fontSize: 15, marginLeft: 4 },

    loaderContainer: { padding: spacing.xl, alignItems: 'center', justifyContent: 'center' },
    loadingText: { marginTop: 10, color: colors.muted, fontSize: fontSizes.body, fontWeight: '500' },
    emptyContainer: { padding: spacing.xl, alignItems: 'center', justifyContent: 'center' },
    emptyText: { color: colors.hint, fontSize: fontSizes.medium, fontWeight: '500' },

    processingOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center' },
    cleanProcessingCard: { backgroundColor: '#FFF', width: width * 0.82, paddingVertical: 30, paddingHorizontal: 20, borderRadius: 16, alignItems: 'center', elevation: 8 },
    processingTitle: { fontSize: 16, fontWeight: '700', color: '#1C3383', marginBottom: 6, textAlign: 'center' },
    processingSubtitle: { fontSize: 13, color: '#666', textAlign: 'center' },
    balanceCard: { backgroundColor: '#FFF', width: width * 0.85, padding: 30, borderRadius: 20, alignItems: 'center', elevation: 5 },
    balanceLabel: { fontSize: 14, color: '#666', fontWeight: '600', letterSpacing: 0.5 },
    balanceDisplayAmount: { fontSize: 38, fontWeight: '800', color: '#1C3383', marginVertical: 12 },
    balanceAccountSubtitle: { fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 25 },
    closeBalanceBtn: { backgroundColor: '#1C3383', paddingVertical: 12, paddingHorizontal: 35, borderRadius: 12 },
    closeBalanceBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' }
});

export default Money;