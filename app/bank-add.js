import { loadSavingsAccounts } from '../services/savingsAccounts';
import AppIcon from '../components/AppIcon';
import { colors, spacing, radius, fontSizes } from '../constants/theme';
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ImageBackground,
    Dimensions,
    Image,
    ActivityIndicator,
    Modal,
    Alert,
    SafeAreaView,
    StatusBar,
    TextInput,
    Platform,
    FlatList
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const { width, height } = Dimensions.get('window');

const BankAdd = () => {
    const router = useRouter();
    const { activate } = useLocalSearchParams();
    const activationOnly = activate === '1';

    // Main Accounts State
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Linked Banks State (from /link-bank/all)
    const [linkedBanks, setLinkedBanks] = useState([]);
    const [loadingLinkedBanks, setLoadingLinkedBanks] = useState(false);

    // Modal & Inactive Accounts State
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [inactiveAccounts, setInactiveAccounts] = useState([]);
    const [inactiveError, setInactiveError] = useState(false);
    const [loadingInactive, setLoadingInactive] = useState(false);

    // Modal Flow States
    const [modalStep, setModalStep] = useState('LIST');
    const [pinStep, setPinStep] = useState('ENTER_PIN');
    const [selectedAccount, setSelectedAccount] = useState(null);

    // Custom Keypad PIN States
    const [upiPin, setUpiPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [activating, setActivating] = useState(false);
    const pinLength = 4;

    // --- STATES FOR "ADD ANOTHER BANK" ---
    const [isOtherBankModalVisible, setIsOtherBankModalVisible] = useState(false);
    const [otherBankStep, setOtherBankStep] = useState('SELECT_BANK');
    const [banksList, setBanksList] = useState([]);
    const [loadingBanksList, setLoadingBanksList] = useState(false);
    const [bankSearchQuery, setBankSearchQuery] = useState('');

    // Form Inputs State
    const [selectedBankName, setSelectedBankName] = useState('');
    const [holderName, setHolderName] = useState('');
    const [accountNo, setAccountNo] = useState('');
    const [ifscCode, setIfscCode] = useState('');
    const [branchName, setBranchName] = useState('');
    const [submittingOtherBank, setSubmittingOtherBank] = useState(false);

    // IFSC Fetch States
    const [fetchingIfsc, setFetchingIfsc] = useState(false);
    const [fetchedBranch, setFetchedBranch] = useState('');
    const [fetchedBankName, setFetchedBankName] = useState('');
    const [ifscError, setIfscError] = useState('');
    const [isIfscValid, setIsIfscValid] = useState(false);

    // Refs
    const banksFetched = useRef(false);
    const ifscTimeout = useRef(null);

    useEffect(() => {
        fetchData();
        fetchLinkedBanks();
    }, []);

    // 1. Fetch Active Accounts (UPI)
    const fetchData = async () => {
        try {
            const token = await SecureStore.getItemAsync('user_token');
            if (!token) {
                setLoading(false);
                return;
            }

            const response = await fetch('https://glbpay-master.onrender.com/api/app/get-all-active-upi', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            const result = await response.json();

            if (result && result.data && Array.isArray(result.data)) {
                setAccounts(result.data);
            }
        } catch (error) {
            console.error('Error fetching active accounts:', error);
        } finally {
            setLoading(false);
        }
    };

    // 2. Fetch Linked Banks from /link-bank/all
    const fetchLinkedBanks = async () => {
        setLoadingLinkedBanks(true);
        try {
            const token = await SecureStore.getItemAsync('user_token');
            if (!token) {
                setLoadingLinkedBanks(false);
                return;
            }

            const response = await fetch('https://glbpay-master.onrender.com/api/app/link-bank/all', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            const result = await response.json();

            if (response.ok && result && result.data && Array.isArray(result.data)) {
                setLinkedBanks(result.data);
            } else {
                setLinkedBanks([]);
            }
        } catch (error) {
            console.error('Error fetching linked banks:', error);
            setLinkedBanks([]);
        } finally {
            setLoadingLinkedBanks(false);
        }
    };

    // 3. Open Modal and Fetch Inactive Accounts
    const handleOpenAddBankModal = useCallback(async () => {
        setIsModalVisible(true);
        setModalStep('LIST');
        setLoadingInactive(true);

        setInactiveError(false);
        try {
            const token = await SecureStore.getItemAsync('user_token');
            const savings = await loadSavingsAccounts(token);
            setInactiveAccounts(savings.filter(account => !account.isUpiActive));
        } catch {
            setInactiveError(true);
        } finally {
            setLoadingInactive(false);
        }
    }, []);

    useEffect(() => {
        if (activationOnly) handleOpenAddBankModal();
    }, [activationOnly, handleOpenAddBankModal]);

    // --- HANDLER FOR "ADD ANOTHER BANK" ---
    const handleOpenAddAnotherBankModal = useCallback(() => {
        setIsOtherBankModalVisible(true);
        setOtherBankStep('SELECT_BANK');
        setBankSearchQuery('');
        setSelectedBankName('');
        setHolderName('');
        setAccountNo('');
        setIfscCode('');
        setBranchName('');
        setFetchedBranch('');
        setFetchedBankName('');
        setIfscError('');
        setIsIfscValid(false);

        if (!banksFetched.current && banksList.length === 0) {
            banksFetched.current = true;
            setLoadingBanksList(true);
            fetch('https://gist.githubusercontent.com/a2ke5e1/df4ae32a80cf614281df88096c17d002/raw/banks.json')
                .then(response => response.json())
                .then(data => {
                    if (Array.isArray(data)) {
                        setBanksList(data);
                    }
                })
                .catch(error => {
                    console.error('Error fetching bank list:', error);
                    Alert.alert('Error', 'Unable to fetch bank list');
                })
                .finally(() => {
                    setLoadingBanksList(false);
                });
        }
    }, [banksList.length]);

    const handleSelectBankFromList = useCallback((bankName) => {
        setSelectedBankName(bankName);
        setOtherBankStep('ENTER_DETAILS');
    }, []);

    // --- IFSC CODE FETCH FUNCTION ---
    const fetchIfscDetails = useCallback(async (code) => {
        if (!code || code.length < 11) {
            setFetchedBranch('');
            setFetchedBankName('');
            setIfscError('');
            setIsIfscValid(false);
            return;
        }

        if (ifscTimeout.current) {
            clearTimeout(ifscTimeout.current);
        }

        ifscTimeout.current = setTimeout(async () => {
            setFetchingIfsc(true);
            setIfscError('');
            setIsIfscValid(false);
            try {
                const response = await fetch(`https://ifsc.razorpay.com/${code.toUpperCase()}`);
                const data = await response.json();

                if (response.ok && data && data.IFSC) {
                    setFetchedBranch(data.BRANCH || '');
                    setFetchedBankName(data.BANK || '');
                    setBranchName(data.BRANCH || '');
                    setIfscError('');
                    setIsIfscValid(true);

                    if (!selectedBankName && data.BANK) {
                        setSelectedBankName(data.BANK);
                    }
                } else {
                    setFetchedBranch('');
                    setFetchedBankName('');
                    setIfscError('❌ Invalid IFSC code');
                    setIsIfscValid(false);
                    setBranchName('');
                }
            } catch (error) {
                console.error('Error fetching IFSC details:', error);
                setFetchedBranch('');
                setFetchedBankName('');
                setIfscError('❌ Could not fetch IFSC details');
                setIsIfscValid(false);
                setBranchName('');
            } finally {
                setFetchingIfsc(false);
            }
        }, 500);
    }, [selectedBankName]);

    const handleIfscChange = useCallback((text) => {
        const formattedText = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
        setIfscCode(formattedText);
        setIfscError('');
        setIsIfscValid(false);

        if (formattedText.length === 11) {
            fetchIfscDetails(formattedText);
        } else {
            setFetchedBranch('');
            setFetchedBankName('');
            setBranchName('');
        }
    }, [fetchIfscDetails]);

    // --- LINK BANK API CALL ---
    const handleAddOtherBankSubmit = useCallback(async () => {
        if (!holderName.trim() || !accountNo.trim() || !ifscCode.trim() || !branchName.trim()) {
            Alert.alert('Required Fields', 'Please fill all bank details');
            return;
        }

        if (ifscError || !isIfscValid) {
            Alert.alert('Invalid IFSC', 'Please enter a valid IFSC code');
            return;
        }

        setSubmittingOtherBank(true);
        try {
            const token = await SecureStore.getItemAsync('user_token');

            if (!token) {
                Alert.alert('Error', 'User not authenticated. Please login again.');
                setSubmittingOtherBank(false);
                return;
            }

            const payload = {
                bank_name: selectedBankName || fetchedBankName,
                holder_name: holderName,
                account_no: accountNo,
                ifsc_code: ifscCode.toUpperCase(),
                branch: branchName,
            };

            const response = await fetch('https://glbpay-master.onrender.com/api/app/link-bank', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (response.ok) {
                Alert.alert('Success ', result?.message || 'Bank account linked successfully!');
                closeOtherBankModal();
                fetchData();
                fetchLinkedBanks(); // Refresh linked banks list
            } else {
                const errorMsg = result?.message || result?.msg || 'Failed to link bank account. Please try again.';
                Alert.alert('Error', errorMsg);
            }

        } catch (error) {
            console.error('Error linking bank:', error);
            Alert.alert('Error', 'Network error. Please check your internet connection and try again.');
        } finally {
            setSubmittingOtherBank(false);
        }
    }, [holderName, accountNo, ifscCode, branchName, selectedBankName, fetchedBankName, ifscError, isIfscValid]);

    const closeOtherBankModal = useCallback(() => {
        setIsOtherBankModalVisible(false);
        if (ifscTimeout.current) {
            clearTimeout(ifscTimeout.current);
        }
        setTimeout(() => {
            setOtherBankStep('SELECT_BANK');
            setSelectedBankName('');
            setHolderName('');
            setAccountNo('');
            setIfscCode('');
            setBranchName('');
            setFetchedBranch('');
            setFetchedBankName('');
            setIfscError('');
            setIsIfscValid(false);
            setBankSearchQuery('');
        }, 300);
    }, []);

    // Select Inactive Account
    const handleSelectAccount = useCallback((account) => {
        setSelectedAccount(account);
        setModalStep('PIN_KEYPAD');
        setPinStep('ENTER_PIN');
        setUpiPin('');
        setConfirmPin('');
    }, []);

    // Custom Keypad Input Handlers
    const handleKeyPress = useCallback((num) => {
        if (pinStep === 'ENTER_PIN') {
            if (upiPin.length < pinLength) {
                setUpiPin(prev => prev + num);
            }
        } else {
            if (confirmPin.length < pinLength) {
                setConfirmPin(prev => prev + num);
            }
        }
    }, [pinStep, upiPin.length, confirmPin.length]);

    const handleBackspace = useCallback(() => {
        if (pinStep === 'ENTER_PIN') {
            if (upiPin.length > 0) setUpiPin(prev => prev.slice(0, -1));
        } else {
            if (confirmPin.length > 0) setConfirmPin(prev => prev.slice(0, -1));
        }
    }, [pinStep, upiPin.length, confirmPin.length]);

    const handleSubmitPin = useCallback(() => {
        if (pinStep === 'ENTER_PIN') {
            if (upiPin.length !== pinLength) {
                Alert.alert('Required', `Please enter a 4-digit UPI PIN`);
                return;
            }
            setPinStep('CONFIRM_PIN');
        } else if (pinStep === 'CONFIRM_PIN') {
            if (confirmPin.length !== pinLength) {
                Alert.alert('Required', `Please confirm your 4-digit UPI PIN`);
                return;
            }

            if (upiPin !== confirmPin) {
                Alert.alert('PIN Mismatch', 'UPI PIN and Confirm PIN do not match! Please try again.');
                setConfirmPin('');
                return;
            }

            triggerActivationApi();
        }
    }, [pinStep, upiPin, confirmPin]);

    const triggerActivationApi = useCallback(async () => {
        setActivating(true);
        try {
            const token = await SecureStore.getItemAsync('user_token');
            const response = await fetch('https://glbpay-master.onrender.com/api/app/activate-upi', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    accountNumber: selectedAccount?.saving_number,
                    upiPin: upiPin,
                    confirmPin: confirmPin,
                }),
            });

            const result = await response.json();

            if (response.ok || result?.msg?.includes('success') || result?.data?.isUpiActive) {
                Alert.alert('Success ', result?.msg || 'UPI activated successfully!');
                closeModal();
                if (activationOnly) return;
                fetchData();
                fetchLinkedBanks();
            } else {
                Alert.alert('Failed', result?.msg || 'Failed to activate UPI');
            }
        } catch (error) {
            console.error('Error activating UPI:', error);
            Alert.alert('Error', 'Something went wrong while activating UPI');
        } finally {
            setActivating(false);
        }
    }, [selectedAccount, upiPin, confirmPin]);

    const closeModal = useCallback(() => {
        setIsModalVisible(false);
        setModalStep('LIST');
        setPinStep('ENTER_PIN');
        setSelectedAccount(null);
        setUpiPin('');
        setConfirmPin('');
        if (activationOnly) router.back();
    }, [activationOnly, router]);

    const currentPinText = pinStep === 'ENTER_PIN' ? upiPin : confirmPin;

    const filteredBanks = useMemo(() => {
        if (!bankSearchQuery.trim()) return banksList;
        return banksList.filter(b => b.toLowerCase().includes(bankSearchQuery.toLowerCase()));
    }, [banksList, bankSearchQuery]);

    const renderBankItem = useCallback(({ item }) => (
        <TouchableOpacity
            style={styles.bankSelectItem}
            activeOpacity={0.7}
            onPress={() => handleSelectBankFromList(item)}
        >
            <View style={styles.bankItemIcon}>
                <MaterialCommunityIcons name="bank-outline" size={20} color={colors.primary} />
            </View>
            <Text style={styles.bankSelectItemText}>{item}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.stroke} />
        </TouchableOpacity>
    ), [handleSelectBankFromList]);

    const isSubmitDisabled = submittingOtherBank || ifscError !== '' || !isIfscValid || ifscCode.length !== 11;

    // Render bank card for linked banks
    const renderLinkedBankCard = useCallback((item, index) => {
        // Get last 4 digits of account number
        const last4Digits = item.account_no ? String(item.account_no).slice(-4) : 'XXXX';
        const bankName = item.bank_name || item.bank || 'Bank Account';

        return (
            <TouchableOpacity key={item._id || index} style={styles.bankCard} activeOpacity={0.8}>
                <View style={styles.bankLogoBox}>
                    <AppIcon name="bank" size={24} />
                </View>
                <View style={styles.bankInfo}>
                    <Text style={styles.bankName}>{bankName} • {last4Digits}</Text>
                    <Text style={styles.accountType}>
                        {item.holder_name || item.account_holder || 'Savings account'}
                    </Text>
                    {item.ifsc_code && (
                        <Text style={styles.ifscText}>IFSC: {item.ifsc_code}</Text>
                    )}
                </View>
            </TouchableOpacity>
        );
    }, []);

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.paper} />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                <ImageBackground
                    source={require('../assets/glb_pay_bg.png')}
                    style={styles.headerBg}
                    imageStyle={{ opacity: 0.1, resizeMode: 'cover' }}
                >
                    <View style={styles.headerOverlay}>
                        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.iconBtn}>
                            <Ionicons name="arrow-back" size={24} color={colors.ink} />
                        </TouchableOpacity>

                        <Text style={styles.headerTitle}>Payment methods</Text>

                        <TouchableOpacity activeOpacity={0.7} style={styles.iconBtn}>
                            <Ionicons name="ellipsis-vertical" size={20} color={colors.ink} />
                        </TouchableOpacity>
                    </View>
                </ImageBackground>

                <View style={styles.content}>
                    <Text style={styles.sectionHeader}>UPI payments</Text>

                    {/* Active Bank Accounts */}
                    {loading ? (
                        <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.xl }} />
                    ) : accounts.length > 0 ? (
                        accounts.map((item, index) => {
                            const last4Digits = item.saving_number ? String(item.saving_number).slice(-4) : 'XXXX';
                            return (
                                <TouchableOpacity key={item._id || index} style={styles.bankCard} activeOpacity={0.8}>
                                    <View style={styles.bankLogoBox}>
                                        <Image
                                            source={require('../assets/icon.png')}
                                            style={{ width: 36, height: 36, resizeMode: 'contain' }}
                                        />
                                    </View>
                                    <View style={styles.bankInfo}>
                                        <Text style={styles.bankName}>GLB Pay Account {last4Digits}</Text>
                                        <Text style={styles.accountType}>Savings account</Text>
                                        {index === 0 && <Text style={styles.primaryBadge}>Primary</Text>}
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    ) : (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyText}>No active bank account linked yet.</Text>
                        </View>
                    )}

                    {/* Linked Banks Section */}
                    <Text style={[styles.sectionHeader, { marginTop: spacing.xl }]}>Linked Bank Accounts</Text>

                    {loadingLinkedBanks ? (
                        <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.xl }} />
                    ) : linkedBanks.length > 0 ? (
                        linkedBanks.map((item, index) => renderLinkedBankCard(item, index))
                    ) : (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyText}>No linked bank accounts found.</Text>
                        </View>
                    )}

                    {/* More Options */}
                    <Text style={[styles.sectionHeader, { marginTop: spacing.xl }]}>More options</Text>

                    {/* Add Bank Account Button */}
                    <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={handleOpenAddBankModal}>
                        <View style={styles.actionIconBox}>
                            <AppIcon name="bank-plus" size={22} />
                        </View>
                        <View style={styles.actionTextContainer}>
                            <Text style={styles.actionTitle}>Add bank account</Text>
                            <Text style={styles.actionSubtitle}>Connect your bank account to send and receive money</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.hint} />
                    </TouchableOpacity>

                    {/* Add Another Bank Option */}
                    <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={handleOpenAddAnotherBankModal}>
                        <View style={styles.actionIconBox}>
                            <AppIcon name="bank-transfer-in" size={22} />
                        </View>
                        <View style={styles.actionTextContainer}>
                            <Text style={styles.actionTitle}>Add another bank</Text>
                            <Text style={styles.actionSubtitle}>Add external bank details manually</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.hint} />
                    </TouchableOpacity>

                    {/* Scan QR Code */}
                    <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={() => router.push('/scan-qr')}>
                        <View style={styles.actionIconBox}>
                            <AppIcon name="qrcode-scan" size={22} />
                        </View>
                        <View style={styles.actionTextContainer}>
                            <Text style={styles.actionTitle}>Scan QR code</Text>
                            <Text style={styles.actionSubtitle}>Pay at shops, merchant QR, or online</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.hint} />
                    </TouchableOpacity>

                    {/* My QR Code */}
                    <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={() => router.push('/qr')}>
                        <View style={styles.actionIconBox}>
                            <AppIcon name="qrcode" size={22} />
                        </View>
                        <View style={styles.actionTextContainer}>
                            <Text style={styles.actionTitle}>My QR code</Text>
                            <Text style={styles.actionSubtitle}>Receive money directly into your account</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.hint} />
                    </TouchableOpacity>

                    {/* Transaction History */}
                    <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={() => router.push('/money')}>
                        <View style={styles.actionIconBox}>
                            <AppIcon name="history" size={22} />
                        </View>
                        <View style={styles.actionTextContainer}>
                            <Text style={styles.actionTitle}>Transaction history</Text>
                            <Text style={styles.actionSubtitle}>Check all completed payments and statements</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.hint} />
                    </TouchableOpacity>

                </View>
            </ScrollView>

            {/* INACTIVE ACCOUNTS & CUSTOM KEYPAD MODAL */}
            <Modal
                visible={isModalVisible}
                animationType="slide"
                transparent={modalStep === 'LIST'}
                statusBarTranslucent={modalStep === 'PIN_KEYPAD'}
                onRequestClose={() => { if (!activating) closeModal(); }}
            >
                {modalStep === 'LIST' ? (
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContainer}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalHeaderTitle}>{activationOnly ? 'Activate UPI' : 'Select Bank Account'}</Text>
                                <TouchableOpacity onPress={closeModal} style={styles.closeBtn}>
                                    <Ionicons name="close" size={22} color="#333" />
                                </TouchableOpacity>
                            </View>

                            <View style={{ maxHeight: 400 }}>
                                {loadingInactive ? (
                                    <View style={styles.loaderContainer}>
                                        <ActivityIndicator size="large" color="#004A99" />
                                        <Text style={styles.loadingText}>Searching inactive bank accounts...</Text>
                                    </View>
                                ) : inactiveError ? (
                                    <TouchableOpacity style={styles.noDataContainer} accessibilityRole="button"
                                        onPress={handleOpenAddBankModal}>
                                        <Text style={styles.noDataText}>Unable to load accounts. Tap to retry.</Text>
                                    </TouchableOpacity>
                                ) : inactiveAccounts.length > 0 ? (
                                    <ScrollView showsVerticalScrollIndicator={false}>
                                        {inactiveAccounts.map((item) => (
                                            <TouchableOpacity
                                                key={item._id}
                                                style={styles.inactiveItemCard}
                                                activeOpacity={0.7}
                                                onPress={() => handleSelectAccount(item)}
                                            >
                                                <View style={styles.inactiveIconBox}>
                                                    <MaterialCommunityIcons name="bank" size={24} color="#004A99" />
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.inactiveHolderName}>{item.account_holder}</Text>
                                                    <Text style={styles.inactiveAccountNo}>Saving A/C: {item.saving_number}</Text>
                                                    <Text style={styles.inactiveBranch}>Branch: {item.branch}</Text>
                                                </View>
                                                <Ionicons name="add-circle" size={26} color="#004A99" />
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                ) : (
                                    <View style={styles.noDataContainer}>
                                        <MaterialCommunityIcons name="alert-circle-outline" size={40} color="#888" />
                                        <Text style={styles.noDataText}>No savings account available for UPI activation.</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    </View>
                ) : (
                    <View style={styles.fullScreenPinModal}>
                        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

                        <SafeAreaView style={styles.fullScreenSafeArea}>
                            <View style={styles.modalTopHeaderRow}>
                                <TouchableOpacity onPress={() => setModalStep('LIST')} style={{ paddingRight: 10 }}>
                                    <Ionicons name="arrow-back" size={24} color="#1C3383" />
                                </TouchableOpacity>
                                <View style={styles.headerLeftInfo}>
                                    <Text style={styles.modalHeaderTitleText}>GLB Pay SECURE UPI ACTIVATION</Text>
                                </View>
                                <Ionicons name="lock-closed" size={20} color="#1C3383" />
                            </View>

                            <View style={styles.pinBankDetailsHeader}>
                                <Text style={styles.pinBankText}>
                                    {selectedAccount?.account_holder} • A/C: XXXXXX{selectedAccount?.saving_number ? String(selectedAccount?.saving_number).slice(-4) : ''}
                                </Text>
                            </View>

                            <View style={styles.pinBodyContainer}>
                                <Text style={styles.enterPinLabel}>
                                    {pinStep === 'ENTER_PIN' ? 'ENTER 4-DIGIT NEW UPI PIN' : 'CONFIRM 4-DIGIT UPI PIN'}
                                </Text>

                                <View style={styles.linesContainer}>
                                    {Array(pinLength).fill(0).map((_, index) => (
                                        <View key={index} style={styles.lineWrapper}>
                                            {currentPinText.length > index ? (
                                                <View style={styles.filledDotIndicator} />
                                            ) : (
                                                <View style={styles.emptyLineIndicator} />
                                            )}
                                        </View>
                                    ))}
                                </View>

                                <View style={styles.securityWarningRow}>
                                    <Ionicons name="shield-checkmark" size={15} color="#64748B" style={{ marginRight: 6 }} />
                                    <Text style={styles.securityWarningText}>You are setting PIN on a secured UPI gateway</Text>
                                </View>
                            </View>

                            {activating && (
                                <View style={styles.activatingOverlay}>
                                    <ActivityIndicator size="large" color="#004A99" />
                                    <Text style={styles.activatingText}>Activating UPI Account...</Text>
                                </View>
                            )}

                            <View style={styles.keypadGrid}>
                                <View style={styles.gridRow}>
                                    {['1', '2', '3'].map((num) => (
                                        <TouchableOpacity key={num} style={styles.gridKey} activeOpacity={0.6} onPress={() => handleKeyPress(num)}>
                                            <Text style={styles.gridKeyText}>{num}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <View style={styles.gridRow}>
                                    {['4', '5', '6'].map((num) => (
                                        <TouchableOpacity key={num} style={styles.gridKey} activeOpacity={0.6} onPress={() => handleKeyPress(num)}>
                                            <Text style={styles.gridKeyText}>{num}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <View style={styles.gridRow}>
                                    {['7', '8', '9'].map((num) => (
                                        <TouchableOpacity key={num} style={styles.gridKey} activeOpacity={0.6} onPress={() => handleKeyPress(num)}>
                                            <Text style={styles.gridKeyText}>{num}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <View style={styles.gridRow}>
                                    <TouchableOpacity style={[styles.gridKey, { backgroundColor: '#F8FAFC' }]} activeOpacity={0.6} onPress={handleBackspace}>
                                        <Ionicons name="backspace-outline" size={24} color="#333" />
                                    </TouchableOpacity>

                                    <TouchableOpacity style={styles.gridKey} activeOpacity={0.6} onPress={() => handleKeyPress('0')}>
                                        <Text style={styles.gridKeyText}>0</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity style={[styles.gridKey, { backgroundColor: '#004A99' }]} activeOpacity={0.6} onPress={handleSubmitPin}>
                                        <Ionicons name="checkmark-sharp" size={26} color="#FFF" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </SafeAreaView>
                    </View>
                )}
            </Modal>

            {/* ADD ANOTHER BANK MODAL */}
            <Modal
                visible={isOtherBankModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={closeOtherBankModal}
            >
                <View style={styles.otherModalOverlay}>
                    <TouchableOpacity
                        style={styles.otherModalBackdrop}
                        activeOpacity={1}
                        onPress={closeOtherBankModal}
                    />
                    <View style={styles.otherModalContainer}>
                        <View style={styles.otherModalHeader}>
                            {otherBankStep === 'ENTER_DETAILS' && (
                                <TouchableOpacity
                                    onPress={() => {
                                        setOtherBankStep('SELECT_BANK');
                                        setIfscError('');
                                        setFetchedBranch('');
                                        setFetchedBankName('');
                                        setIsIfscValid(false);
                                    }}
                                    style={styles.otherBackBtn}
                                >
                                    <Ionicons name="arrow-back" size={22} color={colors.ink} />
                                </TouchableOpacity>
                            )}
                            <Text style={styles.otherModalTitle}>
                                {otherBankStep === 'SELECT_BANK' ? 'Select Bank' : 'Enter Bank Details'}
                            </Text>
                            <TouchableOpacity onPress={closeOtherBankModal} style={styles.otherCloseBtn}>
                                <Ionicons name="close" size={22} color={colors.ink} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.otherModalContent}>
                            {otherBankStep === 'SELECT_BANK' ? (
                                <View style={styles.selectBankStep}>
                                    <View style={styles.searchBarContainer}>
                                        <Ionicons name="search" size={18} color={colors.muted} style={{ marginRight: spacing.sm }} />
                                        <TextInput
                                            placeholder="Search bank name..."
                                            placeholderTextColor={colors.hint}
                                            style={styles.searchInput}
                                            value={bankSearchQuery}
                                            onChangeText={setBankSearchQuery}
                                        />
                                        {bankSearchQuery.length > 0 && (
                                            <TouchableOpacity onPress={() => setBankSearchQuery('')}>
                                                <Ionicons name="close-circle" size={18} color={colors.hint} />
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {loadingBanksList ? (
                                        <View style={styles.otherLoaderContainer}>
                                            <ActivityIndicator size="large" color={colors.primary} />
                                            <Text style={styles.loadingText}>Fetching Banks List...</Text>
                                        </View>
                                    ) : (
                                        <FlatList
                                            data={filteredBanks}
                                            keyExtractor={(item, index) => index.toString()}
                                            keyboardShouldPersistTaps="handled"
                                            showsVerticalScrollIndicator={false}
                                            contentContainerStyle={styles.bankListContent}
                                            renderItem={renderBankItem}
                                            ListEmptyComponent={
                                                <View style={styles.noDataContainer}>
                                                    <Text style={styles.noDataText}>No bank matches your search.</Text>
                                                </View>
                                            }
                                            initialNumToRender={15}
                                            maxToRenderPerBatch={15}
                                            windowSize={10}
                                            removeClippedSubviews={true}
                                        />
                                    )}
                                </View>
                            ) : (
                                <View style={styles.detailsStep}>
                                    <ScrollView
                                        showsVerticalScrollIndicator={false}
                                        keyboardShouldPersistTaps="handled"
                                        contentContainerStyle={styles.detailsScrollContent}
                                    >
                                        <View style={styles.selectedBankBadge}>
                                            <MaterialCommunityIcons name="bank" size={18} color={colors.primary} style={{ marginRight: 6 }} />
                                            <Text style={styles.selectedBankText} numberOfLines={1}>
                                                {selectedBankName || fetchedBankName || 'Select a bank'}
                                            </Text>
                                        </View>

                                        <Text style={styles.inputLabel}>Account Holder Name</Text>
                                        <View style={styles.inputWrapper}>
                                            <Ionicons name="person-outline" size={20} color={colors.muted} style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.formInput}
                                                placeholder="Enter Account Holder Name"
                                                placeholderTextColor={colors.hint}
                                                value={holderName}
                                                onChangeText={setHolderName}
                                            />
                                        </View>

                                        <Text style={styles.inputLabel}>Account Number</Text>
                                        <View style={styles.inputWrapper}>
                                            <MaterialCommunityIcons name="card-text-outline" size={20} color={colors.muted} style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.formInput}
                                                placeholder="Enter Account Number"
                                                placeholderTextColor={colors.hint}
                                                keyboardType="numeric"
                                                value={accountNo}
                                                onChangeText={setAccountNo}
                                            />
                                        </View>

                                        <Text style={styles.inputLabel}>IFSC Code</Text>
                                        <View style={[styles.inputWrapper, ifscError ? styles.inputError : null]}>
                                            <MaterialCommunityIcons name="barcode-scan" size={20} color={colors.muted} style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.formInput}
                                                placeholder="e.g. SBIN0001234"
                                                placeholderTextColor={colors.hint}
                                                autoCapitalize="characters"
                                                value={ifscCode}
                                                onChangeText={handleIfscChange}
                                                maxLength={11}
                                            />
                                            {fetchingIfsc && (
                                                <ActivityIndicator size="small" color={colors.primary} />
                                            )}
                                            {!fetchingIfsc && isIfscValid && (
                                                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                                            )}
                                        </View>

                                        {ifscError ? (
                                            <Text style={styles.ifscErrorText}>{ifscError}</Text>
                                        ) : isIfscValid && fetchedBranch ? (
                                            <View style={styles.ifscFetchedContainer}>
                                                <View style={styles.ifscFetchedRow}>
                                                    <Ionicons name="location-outline" size={16} color={colors.primary} />
                                                    <Text style={styles.ifscFetchedLabel}>Branch:</Text>
                                                    <Text style={styles.ifscFetchedValue}>{fetchedBranch}</Text>
                                                </View>
                                            </View>
                                        ) : ifscCode.length > 0 && ifscCode.length < 11 ? (
                                            <Text style={styles.ifscHintText}>Enter 11 character IFSC code</Text>
                                        ) : null}

                                        {/* Branch Field - NON-EDITABLE */}
                                        <Text style={styles.inputLabel}>Branch</Text>
                                        <View style={[styles.inputWrapper, styles.branchInputDisabled]}>
                                            <Ionicons name="location-outline" size={20} color={colors.hint} style={styles.inputIcon} />
                                            <TextInput
                                                style={[styles.formInput, styles.branchTextDisabled]}
                                                placeholder="Auto-fetched from IFSC"
                                                placeholderTextColor={colors.hint}
                                                value={branchName}
                                                editable={false}
                                                pointerEvents="none"
                                            />
                                            {isIfscValid && (
                                                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                                            )}
                                        </View>

                                        <TouchableOpacity
                                            style={[styles.submitBtn, isSubmitDisabled ? styles.submitBtnDisabled : null]}
                                            activeOpacity={0.8}
                                            onPress={handleAddOtherBankSubmit}
                                            disabled={isSubmitDisabled}
                                        >
                                            {submittingOtherBank ? (
                                                <ActivityIndicator color={colors.white} size="small" />
                                            ) : (
                                                <Text style={styles.submitBtnText}>ADD BANK ACCOUNT</Text>
                                            )}
                                        </TouchableOpacity>
                                    </ScrollView>
                                </View>
                            )}
                        </View>
                    </View>
                </View>
            </Modal>

        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.paper,
    },
    scrollContent: {
        paddingBottom: 35,
    },
    headerBg: {
       backgroundColor: colors.deep,
       borderBottomLeftRadius: radius.xl,
       borderBottomRightRadius: radius.xl,
       overflow: 'hidden',
        width: width,
        height: 128,
        justifyContent: 'flex-start',
    },
    headerOverlay: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingTop: Platform.OS === 'ios' ? 10 : 25,
        marginTop: 21,
    },
    headerTitle: {
        fontSize: fontSizes.title,
        fontWeight: '700',
        color: colors.white,
    },
    iconBtn: {
        padding: 6,
        backgroundColor: colors.white,
        borderRadius: 20,
    },
    content: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.xl,
    },
    sectionHeader: {
        fontSize: fontSizes.input,
        fontWeight: '700',
        color: colors.primary,
        marginBottom: spacing.md,
        letterSpacing: 0.3,
    },
    bankCard: {
       shadowColor: colors.shadow,
       shadowOpacity: 0.06,
       shadowRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        padding: spacing.lg,
        borderRadius: radius.lg,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: colors.line,
        elevation: 2,
    },
    bankLogoBox: {
        width: 40,
        height: 40,
        borderRadius: radius.md,
        backgroundColor: colors.lilac,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.lg,
        borderWidth: 1,
        borderColor: colors.stroke,
        overflow: 'hidden',
    },
    bankInfo: {
        flex: 1,
    },
    bankName: {
        fontSize: fontSizes.input,
        fontWeight: '600',
        color: colors.ink,
    },
    accountType: {
        fontSize: fontSizes.body,
        color: colors.muted,
        marginTop: 2,
    },
    ifscText: {
        fontSize: fontSizes.caption,
        color: colors.hint,
        marginTop: 2,
    },
    primaryBadge: {
        fontSize: fontSizes.small,
        color: colors.primary,
        fontWeight: '600',
        marginTop: 2,
    },
    emptyCard: {
       borderWidth: 1,
       borderColor: colors.line,
       shadowColor: colors.shadow,
       shadowOpacity: 0.06,
       shadowRadius: 10,
       elevation: 2,
        backgroundColor: colors.white,
        padding: 18,
        borderRadius: radius.lg,
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    emptyText: {
        color: colors.muted,
        fontSize: fontSizes.body,
    },
    actionCard: {
       shadowColor: colors.shadow,
       shadowOpacity: 0.06,
       shadowRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        paddingVertical: 14,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: colors.line,
        elevation: 2,
    },
    actionIconBox: {
        width: 46,
        height: 46,
        borderRadius: radius.md,
        backgroundColor: colors.peach,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    actionTextContainer: {
        flex: 1,
        paddingRight: spacing.sm,
    },
    actionTitle: {
        fontSize: fontSizes.medium,
        fontWeight: '600',
        color: colors.deep,
    },
    actionSubtitle: {
        fontSize: fontSizes.caption,
        color: colors.muted,
        marginTop: 2,
        lineHeight: 16,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        padding: 20,
        minHeight: 320,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        marginBottom: 15,
    },
    modalHeaderTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1F1F1F',
    },
    closeBtn: {
        padding: 4,
        backgroundColor: '#F2F4F7',
        borderRadius: 15,
    },
    loaderContainer: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        color: '#5F6368',
        fontSize: 14,
    },
    noDataContainer: {
        paddingVertical: 30,
        alignItems: 'center',
    },
    noDataText: {
        marginTop: 8,
        color: '#70757A',
        fontSize: 15,
    },
    inactiveItemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    inactiveIconBox: {
        width: 42,
        height: 42,
        borderRadius: 10,
        backgroundColor: '#EBF3FA',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    inactiveHolderName: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1F1F1F',
    },
    inactiveAccountNo: {
        fontSize: 13,
        color: '#4A5568',
        marginTop: 2,
    },
    inactiveBranch: {
        fontSize: 12,
        color: '#718096',
    },
    fullScreenPinModal: {
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor: '#FFFFFF',
    },
    fullScreenSafeArea: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        justifyContent: 'space-between',
    },
    modalTopHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 10) + 10 : 10,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        backgroundColor: '#FFFFFF',
    },
    headerLeftInfo: {
        flex: 1,
    },
    modalHeaderTitleText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#64748B',
        letterSpacing: 0.8,
    },
    pinBankDetailsHeader: {
        paddingVertical: 14,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    pinBankText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#004A99',
        paddingHorizontal: 20,
        textAlign: 'center',
    },
    pinBodyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    enterPinLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#475569',
        letterSpacing: 1.2,
        marginBottom: 30,
    },
    linesContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        width: '80%',
        height: 50,
    },
    lineWrapper: {
        width: 40,
        height: 40,
        marginHorizontal: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyLineIndicator: {
        width: 16,
        height: 2,
        backgroundColor: '#CBD5E1',
        borderRadius: 1,
    },
    filledDotIndicator: {
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#004A99',
    },
    securityWarningRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 35,
    },
    securityWarningText: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '500',
    },
    activatingOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    activatingText: {
        marginTop: 12,
        fontSize: 15,
        fontWeight: '600',
        color: '#004A99',
    },
    keypadGrid: {
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    gridRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    gridKey: {
        flex: 1,
        height: height * 0.085,
        minHeight: 68,
        justifyContent: 'center',
        alignItems: 'center',
        borderRightWidth: 1,
        borderRightColor: '#E2E8F0',
    },
    gridKeyText: {
        fontSize: 26,
        color: '#0F172A',
        fontWeight: '400',
    },
    otherModalOverlay: {
        flex: 1,
        backgroundColor: colors.shade,
        justifyContent: 'flex-end',
    },
    otherModalBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    otherModalContainer: {
        backgroundColor: colors.white,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: height * 0.6,
        maxHeight: height * 0.6,
        overflow: 'hidden',
    },
    otherModalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.line,
        minHeight: 56,
        backgroundColor: colors.white,
        zIndex: 10,
    },
    otherBackBtn: {
        paddingRight: 10,
    },
    otherModalTitle: {
        flex: 1,
        fontSize: 17,
        fontWeight: '700',
        color: colors.deep,
        textAlign: 'center',
    },
    otherCloseBtn: {
        padding: spacing.xs,
        backgroundColor: colors.paper,
        borderRadius: 15,
    },
    otherModalContent: {
        flex: 1,
        paddingHorizontal: spacing.lg,
        paddingTop: 10,
    },
    selectBankStep: {
        flex: 1,
    },
    detailsStep: {
        flex: 1,
    },
    bankListContent: {
        paddingBottom: 10,
    },
    detailsScrollContent: {
        paddingBottom: 10,
    },
    otherLoaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 30,
    },
    searchBarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.paper,
        paddingHorizontal: spacing.md,
        borderRadius: 10,
        height: 42,
        marginBottom: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: fontSizes.body,
        color: colors.ink,
        paddingVertical: 0,
    },
    bankSelectItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.paper,
        minHeight: 48,
    },
    bankItemIcon: {
        width: 30,
        height: 30,
        borderRadius: radius.md,
        backgroundColor: colors.lilac,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    bankSelectItemText: {
        flex: 1,
        fontSize: fontSizes.body,
        fontWeight: '500',
        color: colors.ink,
    },
    selectedBankBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.peach,
        padding: 10,
        borderRadius: 8,
        marginBottom: spacing.md,
        minHeight: 42,
    },
    selectedBankText: {
        fontSize: fontSizes.small,
        fontWeight: '600',
        color: colors.primary,
        flex: 1,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: colors.muted,
        marginBottom: spacing.xs,
        marginTop: spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    inputWrapper: {
       minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.stroke,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        height: 42,
        backgroundColor: colors.paper,
    },
    inputError: {
        borderColor: colors.danger,
    },
    inputIcon: {
        marginRight: 10,
    },
    formInput: {
        flex: 1,
        fontSize: fontSizes.body,
        color: colors.ink,
        paddingVertical: 0,
        height: 42,
    },
    ifscErrorText: {
        color: colors.danger,
        fontSize: fontSizes.caption,
        marginTop: spacing.xs,
        marginLeft: spacing.xs,
    },
    ifscHintText: {
        color: colors.hint,
        fontSize: fontSizes.caption,
        marginTop: spacing.xs,
        marginLeft: spacing.xs,
    },
    ifscFetchedContainer: {
        backgroundColor: colors.mint,
        borderRadius: 8,
        padding: 10,
        marginTop: 6,
        borderWidth: 1,
        borderColor: colors.mint,
    },
    ifscFetchedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 2,
    },
    ifscFetchedLabel: {
        fontSize: fontSizes.caption,
        fontWeight: '600',
        color: colors.muted,
        marginLeft: spacing.xs,
        width: 55,
    },
    ifscFetchedValue: {
        fontSize: fontSizes.caption,
        fontWeight: '500',
        color: colors.ink,
        flex: 1,
    },
    branchInputDisabled: {
        backgroundColor: colors.paper,
        borderColor: colors.line,
    },
    branchTextDisabled: {
        color: colors.ink,
        opacity: 0.8,
    },
    submitBtn: {
       minHeight: 52,
        backgroundColor: colors.primary,
        height: 44,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 14,
        elevation: 2,
    },
    submitBtnDisabled: {
        backgroundColor: colors.hint,
        opacity: 0.6,
    },
    submitBtnText: {
        color: colors.white,
        fontSize: fontSizes.body,
        fontWeight: '700',
        letterSpacing: 0.5,
    }
});

export default BankAdd;