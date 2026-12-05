import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    ImageBackground,
    Dimensions,
    ActivityIndicator,
    Alert,
    Image,
    TouchableOpacity,
    SafeAreaView,
    Modal,
    Platform,
    StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import * as ScreenCapture from 'expo-screen-capture';
import { useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

const { width, height } = Dimensions.get('window');

const Money = () => {
    const router = useRouter();
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [userProfile, setUserProfile] = useState(null);

    // Dynamic Transaction History States
    const [transactions, setTransactions] = useState([]);
    const [loadingTxn, setLoadingTxn] = useState(false);
    const [showAllTxn, setShowAllTxn] = useState(false);
    const [dateFilter, setDateFilter] = useState('ALL');
    const [downloading, setDownloading] = useState(false);

    // Full Screen UPI PIN Flow States
    const [isPinActive, setIsPinActive] = useState(false);
    const [pin, setPin] = useState('');
    const pinLength = 4;
    const [activeAccountForBalance, setActiveAccountForBalance] = useState(null);

    // Processing & Balance Custom Overlays
    const [isProcessing, setIsProcessing] = useState(false);
    const [fetchedBalance, setFetchedBalance] = useState(null);
    const [showBalanceModal, setShowBalanceModal] = useState(false);

    useEffect(() => {
        fetchActiveAccounts();
        fetchTransactions();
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
                const response = await fetch('https://glbpay.onrender.com/api/app/consumer-profile', {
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

    const fetchActiveAccounts = async () => {
        try {
            setLoading(true);
            const token = await SecureStore.getItemAsync('user_token');

            const response = await fetch(`https://glbpay.onrender.com/api/app/get-all-active-upi`, {
                method: "GET",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const jsonResult = await response.json();

            if (jsonResult && jsonResult.data) {
                setAccounts(jsonResult.data);
            }
        } catch (error) {
            Alert.alert(`Something went wrong!`);
        } finally {
            setLoading(false);
        }
    };

    const fetchTransactions = async () => {
        try {
            setLoadingTxn(true);
            const token = await SecureStore.getItemAsync('user_token');

            const response = await fetch(`https://glbpay.onrender.com/api/app/all-txn`, {
                method: "GET",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const jsonResult = await response.json();

            if (jsonResult && jsonResult.data) {
                setTransactions(jsonResult.data);
            }
        } catch (error) {
            console.log("Transaction load error:", error);
        } finally {
            setLoadingTxn(false);
        }
    };

    // 🚀 HANDLE TRANSACTION CLICK - Navigate to Payment Success
    const handleTransactionClick = (item) => {
        const displayName = item.name || item.desc || 'Transfer';
        const txnId = item.transactionId || item.id || `GLB${Math.floor(1000000000 + Math.random() * 9000000000)}`;

        router.push({
            pathname: '/payment-success',
            params: {
                amount: item.amount || '0.00',
                merchantName: displayName,
                receiverUpiId: item.receiverUpiId || item.upiId || '',
                senderUpiId: item.senderUpiId || 'vanshtiwari9091@oksbi',
                senderBankName: 'GLB Payment Savings Account',
                receiverBankName: item.receiverBankName || displayName || 'Receiver Bank Account',
                transactionId: txnId,
                type: item.type || 'DEBIT'
            }
        });
    };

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

            const filterLabel = dateFilter === 'ALL' ? 'All Transactions' :
                dateFilter === 'TODAY' ? 'Today' :
                    dateFilter === 'YESTERDAY' ? 'Yesterday' : 'Last 7 Days';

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
                    const displayName = item.name || item.desc || 'Transfer';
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
        const sevenDaysAgoStart = todayStart - 7 * 24 * 60 * 60 * 1000;

        return transactions.filter(item => {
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
            setPin(prev => prev + num);
        }
    };

    const handleBackspace = () => {
        if (pin.length > 0) {
            setPin(prev => prev.slice(0, -1));
        }
    };

    const triggerCheckBalance = (account) => {
        if (isProcessing) return;
        setPin('');
        setFetchedBalance(null);
        setActiveAccountForBalance(account);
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

        const currentAccountNumber = activeAccountForBalance.saving_number;

        try {
            const token = await SecureStore.getItemAsync('user_token');

            setTimeout(async () => {
                try {
                    const response = await fetch(`https://glbpay.onrender.com/api/app/account-balance`, {
                        method: "POST",
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            accountNumber: currentAccountNumber,
                            upiPin: pin
                        })
                    });

                    const result = await response.json();
                    setIsProcessing(false);

                    if (response.ok && result.data) {
                        setFetchedBalance(result.data.balance);
                        setShowBalanceModal(true);
                        setPin('');
                    } else {
                        Alert.alert('Verification Failed', result.msg || 'Invalid UPI PIN');
                        setPin('');
                    }
                } catch (error) {
                    setIsProcessing(false);
                    Alert.alert('Error', 'Failed to connect to server');
                    setPin('');
                }
            }, 3500);

        } catch (error) {
            setIsProcessing(false);
            Alert.alert('Security Error', 'Process failure');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#E9EFFC" />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>

                <ImageBackground
                    source={require('../../assets/glb_pay_profile.png')}
                    style={styles.headerBg}
                    imageStyle={{ resizeMode: 'stretch' }}
                >
                    <View style={styles.logoHeaderContainer}>
                        <Image source={require('../../assets/icon.png')} style={styles.headerLogo} />
                        <Text style={styles.headerTitle}>Money</Text>
                    </View>
                </ImageBackground>

                <View style={styles.content}>
                    {/* Dynamic Bank Accounts Section */}
                    <View style={styles.section}>
                        {loading ? (
                            <View style={styles.loaderContainer}>
                                <ActivityIndicator size="small" color="#1C3383" />
                                <Text style={styles.loadingText}>Fetching accounts...</Text>
                            </View>
                        ) : accounts.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>No active accounts found</Text>
                            </View>
                        ) : (
                            accounts.map((bank, index) => (
                                <View key={bank._id || index} style={styles.bankItem}>
                                    <Image source={require('../../assets/icon.png')} style={styles.bankLogoImage} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.bankName}>GLB Payment ••••{getLastFourDigits(bank.saving_number)}</Text>
                                        <Text style={styles.accountType}>Savings account</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => triggerCheckBalance(bank)} disabled={isProcessing}>
                                        <Text style={styles.checkBalance}>Check balance</Text>
                                    </TouchableOpacity>
                                </View>
                            ))
                        )}
                    </View>

                    {/* Transaction History Section */}
                    <View style={styles.historySection}>
                        <View style={styles.historyHeader}>
                            <Text style={styles.sectionTitle}>Transaction history</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                {filteredTxnList.length > 0 && (
                                    <TouchableOpacity
                                        onPress={downloadStatement}
                                        disabled={downloading}
                                        style={styles.downloadBtn}
                                    >
                                        {downloading ? (
                                            <ActivityIndicator size="small" color="#1C3383" />
                                        ) : (
                                            <>
                                                <Ionicons name="download-outline" size={18} color="#1C3383" />
                                                <Text style={styles.downloadBtnText}>PDF</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                )}
                                {filteredTxnList.length > 10 && (
                                    <TouchableOpacity onPress={() => setShowAllTxn(!showAllTxn)}>
                                        <Text style={styles.seeAll}>
                                            {showAllTxn ? 'See less ^' : `See all >`}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        {/* Date Filter Tabs Container */}
                        <View style={styles.filterContainer}>
                            {['ALL', 'TODAY', 'YESTERDAY', '7_DAYS'].map((filterType) => (
                                <TouchableOpacity
                                    key={filterType}
                                    style={[styles.filterTab, dateFilter === filterType && styles.activeFilterTab]}
                                    onPress={() => setDateFilter(filterType)}
                                >
                                    <Text style={[styles.filterTabText, dateFilter === filterType && styles.activeFilterTabText]}>
                                        {filterType === '7_DAYS' ? '7 Days' : filterType.charAt(0) + filterType.slice(1).toLowerCase()}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {loadingTxn ? (
                            <View style={styles.loaderContainer}>
                                <ActivityIndicator size="small" color="#1C3383" />
                                <Text style={styles.loadingText}>Loading statements...</Text>
                            </View>
                        ) : visibleTransactions.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>No statements record found</Text>
                            </View>
                        ) : (
                            visibleTransactions.map((item, index) => {
                                const displayName = getTxnDisplayDetails(item);
                                const isCredit = item.type === 'CREDIT';
                                return (
                                    <TouchableOpacity
                                        key={item.id || index}
                                        style={styles.historyItem}
                                        onPress={() => handleTransactionClick(item)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.avatar, { backgroundColor: isCredit ? '#00C853' : '#1C3383' }]}>
                                            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>
                                                {displayName ? displayName[0].toUpperCase() : 'T'}
                                            </Text>
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 15 }}>
                                            <Text style={styles.historyName} numberOfLines={1}>{displayName}</Text>
                                            <Text style={styles.historyDate}>{formatTxnDate(item.date)}</Text>
                                        </View>
                                        <Text style={[styles.historyAmount, { color: isCredit ? '#00C853' : '#1C3383' }]}>
                                            {isCredit ? `+ ₹${item.amount}` : `₹${item.amount}`}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* --- FULL SCREEN MODAL FOR ENTER THE UPI (GLB Payment) PIN--- */}
            <Modal
                visible={isPinActive}
                transparent={false}
                animationType="slide"
                statusBarTranslucent={true}
                onRequestClose={() => setIsPinActive(false)}
            >
                <SafeAreaView style={styles.absoluteFullScreenPinContainer}>
                    <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

                    <View style={styles.modalTopHeaderRow}>
                        <View style={styles.headerLeftInfo}>
                            <Text style={styles.modalHeaderTitleText}>GLB Payment SECURE UPI TRANSACTION</Text>
                        </View>
                        <Ionicons name="lock-closed" size={15} color="#1C3383" />
                    </View>

                    <View style={styles.pinBankDetailsHeader}>
                        <Text style={styles.pinBankText}>
                            GLB Payment Savings Account : XXXXXX{getLastFourDigits(activeAccountForBalance?.saving_number)}
                        </Text>
                    </View>

                    <View style={styles.pinBodyContainer}>
                        <Text style={styles.enterPinLabel}>ENTER 4-DIGIT UPI PIN</Text>

                        <View style={styles.linesContainer}>
                            {Array(pinLength).fill(0).map((_, index) => (
                                <View key={index} style={styles.lineWrapper}>
                                    {pin.length > index ? (
                                        <View style={styles.filledDotIndicator} />
                                    ) : (
                                        <View style={styles.emptyLineIndicator} />
                                    )}
                                </View>
                            ))}
                        </View>

                        <View style={styles.securityWarningRow}>
                            <Ionicons name="shield-checkmark" size={14} color="#64748B" style={{ marginRight: 5 }} />
                            <Text style={styles.securityWarningText}>You are entering PIN on a secured UPI gateway</Text>
                        </View>
                    </View>

                    <View style={styles.keypadGrid}>
                        <View style={styles.gridRow}>
                            {['1', '2', '3'].map(num => (
                                <TouchableOpacity key={num} style={styles.gridKey} onPress={() => handleKeyPress(num)}>
                                    <Text style={styles.gridKeyText}>{num}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <View style={styles.gridRow}>
                            {['4', '5', '6'].map(num => (
                                <TouchableOpacity key={num} style={styles.gridKey} onPress={() => handleKeyPress(num)}>
                                    <Text style={styles.gridKeyText}>{num}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <View style={styles.gridRow}>
                            {['7', '8', '9'].map(num => (
                                <TouchableOpacity key={num} style={styles.gridKey} onPress={() => handleKeyPress(num)}>
                                    <Text style={styles.gridKeyText}>{num}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <View style={styles.gridRow}>
                            <TouchableOpacity style={[styles.gridKey, { backgroundColor: '#F8FAFC' }]} onPress={handleBackspace}>
                                <Ionicons name="backspace-outline" size={24} color="#333" />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.gridKey} onPress={() => handleKeyPress('0')}>
                                <Text style={styles.gridKeyText}>0</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={[styles.gridKey, { backgroundColor: '#1C3383' }]} onPress={handleSubmitPin}>
                                <Ionicons name="checkmark-sharp" size={26} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </SafeAreaView>
            </Modal>

            {/* --- CLEAN PRODUCTION LOADER --- */}
            <Modal visible={isProcessing} transparent={true} animationType="fade">
                <View style={styles.processingOverlay}>
                    <View style={styles.cleanProcessingCard}>
                        <ActivityIndicator size="large" color="#1C3383" style={{ marginBottom: 18 }} />
                        <Text style={styles.processingTitle}>Verifying UPI Credentials</Text>
                        <Text style={styles.processingSubtitle}>Contacting bank servers safely...</Text>
                    </View>
                </View>
            </Modal>

            {/* --- SECURE BALANCE DISPLAY OVERLAY --- */}
            <Modal visible={showBalanceModal} transparent={true} animationType="fade" onRequestClose={() => setShowBalanceModal(false)}>
                <View style={styles.processingOverlay}>
                    <View style={styles.balanceCard}>
                        <Ionicons name="checkmark-circle" size={54} color="green" style={{ marginBottom: 12 }} />
                        <Text style={styles.balanceLabel}>Available Balance</Text>
                        <Text style={styles.balanceDisplayAmount}>₹{fetchedBalance}</Text>
                        <Text style={styles.balanceAccountSubtitle}>
                            Account: GLB Payment (••••{getLastFourDigits(activeAccountForBalance?.saving_number)})
                        </Text>
                        
                        <TouchableOpacity style={styles.closeBalanceBtn} onPress={() => setShowBalanceModal(false)}>
                            <Text style={styles.closeBalanceBtnText}>Dismiss</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#E9EFFC' },
    headerBg: { width: width, height: 160, justifyContent: 'flex-end', padding: 20 },
    logoHeaderContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    headerLogo: { width: 40, height: 40, borderRadius: 8, marginRight: 12, resizeMode: 'contain' },
    headerTitle: { fontSize: 32, fontWeight: 'bold', color: '#000' },
    content: { paddingHorizontal: 20, marginTop: 10 },

    section: { backgroundColor: '#E9F0FD', borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#E0E0E0' },
    historySection: { backgroundColor: '#E9F0FD', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#E0E0E0' },

    bankItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
    bankLogoImage: { width: 50, height: 50, borderRadius: 25, marginRight: 15, resizeMode: 'contain', borderWidth: 1, borderColor: '#E0E0E0' },
    bankName: { fontWeight: '800', fontSize: 18 },
    accountType: { color: '#555', fontSize: 16, marginTop: 4 },
    checkBalance: { color: '#1C3383', fontSize: 16, fontWeight: '700' },

    historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    sectionTitle: { fontSize: 20, fontWeight: '800' },
    seeAll: { color: '#1C3383', fontWeight: '700', fontSize: 16 },

    downloadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E8F0FE',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#1C3383',
        gap: 4
    },
    downloadBtnText: {
        color: '#1C3383',
        fontWeight: '700',
        fontSize: 12
    },

    filterContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, backgroundColor: '#E2EAF8', borderRadius: 10, padding: 4 },
    filterTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
    activeFilterTab: { backgroundColor: '#FFF', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
    filterTabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
    activeFilterTabText: { color: '#1C3383', fontWeight: '700' },

    historyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        paddingBottom: 10,
        paddingHorizontal: 5,
        borderRadius: 8,
    },
    avatar: { width: 45, height: 45, borderRadius: 22.5, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E0E0E0' },
    historyName: { fontWeight: '700', fontSize: 17 },
    historyDate: { color: '#777', fontSize: 15, marginTop: 2 },
    historyAmount: { fontWeight: '800', fontSize: 17 },

    loaderContainer: { padding: 20, alignItems: 'center', justifyContent: 'center' },
    loadingText: { marginTop: 10, color: '#555', fontSize: 14, fontWeight: '500' },
    emptyContainer: { padding: 20, alignItems: 'center', justifyContent: 'center' },
    emptyText: { color: '#888', fontSize: 15, fontWeight: '500' },

    absoluteFullScreenPinContainer: {
        flex: 1,
        backgroundColor: '#FFF',
        height: height
    },
    modalTopHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 25,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        backgroundColor: '#FFF'
    },
    headerLeftInfo: { flexDirection: 'column' },
    modalHeaderTitleText: { fontSize: 12, fontWeight: '700', color: '#64748B', letterSpacing: 0.8 },
    pinBankDetailsHeader: { paddingVertical: 16, backgroundColor: '#F8FAFC', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    pinBankText: { fontSize: 14, fontWeight: '600', color: '#1C3383', paddingHorizontal: 20, textAlign: 'center' },
    pinBodyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
    enterPinLabel: { fontSize: 14, fontWeight: '700', color: '#475569', letterSpacing: 1.5, marginBottom: 35 },
    linesContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', width: '80%', height: 50 },
    lineWrapper: { width: 40, height: 40, marginHorizontal: 10, justifyContent: 'center', alignItems: 'center' },
    emptyLineIndicator: { width: 16, height: 2, backgroundColor: '#CBD5E1', borderRadius: 1 },
    filledDotIndicator: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#1C3383' },
    securityWarningRow: { flexDirection: 'row', alignItems: 'center', marginTop: 45 },
    securityWarningText: { fontSize: 12, color: '#64748B', fontWeight: '500' },

    keypadGrid: { backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
    gridRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    gridKey: { flex: 1, height: height * 0.09, minHeight: 72, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
    gridKeyText: { fontSize: 28, color: '#0F172A', fontWeight: '400' },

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