import { colors, spacing, radius, fontSizes } from '../constants/theme';
import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    Alert,
    Modal,
    Dimensions,
    TouchableWithoutFeedback,
    Image,
    ActivityIndicator,
    ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { specialQrUpiId } from '../utils/accountQr';
import QRCode from 'react-native-qrcode-svg';
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import ViewShot from 'react-native-view-shot';

const { width } = Dimensions.get('window');

const QRPage = () => {
    const router = useRouter();
    const shareViewRef = useRef(null); // Invisible clean layout capture karne ke liye reference
    const [modalVisible, setModalVisible] = useState(false);

    // API States
    const [accounts, setAccounts] = useState([]);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [loading, setLoading] = useState(true);

    // Dropdown open/close state
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const specialUpi = specialQrUpiId(selectedAccount);
    const getUpiId = () => specialUpi || selectedAccount?.upiIds?.[0] || '';

    const getUpiData = () => {
        const upiId = getUpiId();
        const name = selectedAccount ? selectedAccount.account_holder : "Welcome User";
        return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&cu=INR`;
    };

    const renderQr = (size, logoSize, logoBorderRadius) => {
        if (specialUpi) {
            return <Image source={require('../assets/special_qr.png')}
                resizeMode="contain" style={{ width: size, height: size }} />;
        }


        return (
            <QRCode
                value={getUpiData()}
                size={size}
                logo={require('../assets/icon.png')}
                logoSize={logoSize}
                logoBackgroundColor={colors.white}
                logoBorderRadius={logoBorderRadius}
            />
        );
    };

    // Share action captures the beautiful layout cleanly
    const onShare = async () => {
        if (!getUpiId()) return Alert.alert("Select an account with an active UPI ID.");
        if (!shareViewRef.current) {
            Alert.alert("Error", "Layout capturing reference is not ready!");
            return;
        }

        try {
            // ViewShot capturing the hidden stylish QR card directly
            const uri = await shareViewRef.current.capture();

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                    mimeType: 'image/png',
                    dialogTitle: 'Share my UPI QR Code',
                    UTI: 'public.png',
                });
            } else {
                Alert.alert("Sharing is not available on this device");
            }
        } catch (error) {
            Alert.alert("Something went wrong while sharing: " + error.message);
        }
    };

    const [loadFailed, setLoadFailed] = useState(false);
    const [retry, setRetry] = useState(0);

    useFocusEffect(React.useCallback(() => {
        let active = true;
        const loadAccounts = async () => {
            setLoading(true);
            setLoadFailed(false);
            try {
                const token = await SecureStore.getItemAsync('user_token');
                const response = await fetch('https://glbpay-master.onrender.com/api/app/get-all-active-upi', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!response.ok && response.status !== 404) throw new Error();
                const data = response.status === 404 ? [] : (await response.json()).data;
                if (!Array.isArray(data)) throw new Error();
                if (!active) return;
                const available = data.filter(account => specialQrUpiId(account) || account?.upiIds?.[0]);
                setAccounts(available);
                setSelectedAccount(previous => available.find(item => item._id === previous?._id) || available[0] || null);
            } catch {
                if (active) setLoadFailed(true);
            } finally {
                if (active) setLoading(false);
            }
        };
        loadAccounts();
        return () => { active = false; };
    }, [retry]));

    if (loading || loadFailed || !getUpiId()) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.iconButton} accessibilityLabel="Back">
                        <Ionicons name="arrow-back" size={26} color={colors.ink} />
                    </TouchableOpacity>
                </View>
                {loading ? <ActivityIndicator size="large" color={colors.primary} /> : (
                    <TouchableOpacity
                        style={[styles.card, { alignItems: 'center', padding: 24 }]}
                        accessibilityRole="button"
                        onPress={() => loadFailed ? setRetry(value => value + 1) : router.push('/bank-add?activate=1')}
                    >
                        <Ionicons name="qr-code-outline" size={56} color={colors.primary} />
                        <Text style={styles.upiId}>{loadFailed ? 'Unable to load UPI ID' : 'No active UPI ID'}</Text>
                        <Text style={styles.subText}>{loadFailed ? 'Check your connection and try again.' : 'Set your UPI PIN to get your QR code.'}</Text>
                        <View style={styles.btnPrimary}>
                            <Text style={styles.btnPrimaryText}>{loadFailed ? 'Try again' : 'Activate UPI'}</Text>
                        </View>
                    </TouchableOpacity>
                )}
            </SafeAreaView>
        );
    }

    const getLastFourDigits = (savingNumber) => {
        if (!savingNumber) return "0000";
        const numStr = savingNumber.toString();
        return numStr.slice(-4);
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* --- HIDDEN VIEW FOR SHARING --- */}
            {/* Yeh view screen se bahar/off-screen position par render hota hai strictly share image capture karne ke liye */}
            <View style={styles.hiddenCaptureWrapper}>
                <ViewShot ref={shareViewRef} options={{ format: 'png', quality: 1.0 }}>
                    <View style={styles.shareableCardContainer}>
                        {/* 1. Share Header (Avatar & Name in lowercase) */}
                        <View style={styles.shareHeader}>
                            <View style={styles.shareAvatar}>
                                <Text style={styles.shareAvatarText}>
                                    {selectedAccount ? selectedAccount.account_holder.charAt(0).toUpperCase() : "S"}
                                </Text>
                            </View>
                            <Text style={styles.shareName}>
                                {selectedAccount ? selectedAccount.account_holder : "Satyam Sahani"}
                            </Text>
                        </View>

                        {/* 2. White Card holding QR and UPI ID */}
                        <View style={styles.whiteQRBox}>
                            <View style={styles.qrInner}>
                                {renderQr(230, 55, 12)}
                            </View>
                            <Text style={styles.cardUpiText}>
                                UPI ID: {getUpiId()}
                            </Text>
                        </View>

                        {/* 3. Scan & Pay footer promotion */}
                        <Text style={styles.scanToPayText}>
                            Scan to pay with GLB Pay App
                        </Text>
                    </View>
                </ViewShot>
            </View>

            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
                        <Ionicons name="arrow-back" size={26} color={colors.ink} />
                    </TouchableOpacity>

                    <View style={styles.headerRight}>
                        <TouchableOpacity onPress={() => Alert.alert("Download", "QR Downloaded!")} style={styles.iconButton}>
                            <Ionicons name="download-outline" size={26} color={colors.ink} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.iconButton}>
                            <Ionicons name="ellipsis-vertical" size={26} color={colors.ink} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* --- ORIGINAL SCREEN CARD DESIGN --- */}
                <View style={styles.card}>
                    {/* Tap to View Full QR Action Area */}
                    <TouchableOpacity
                        style={styles.cardUpperArea}
                        onPress={() => setModalVisible(true)}
                        activeOpacity={0.9}
                    >
                        <View style={styles.userInfo}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>
                                    {selectedAccount ? selectedAccount.account_holder.charAt(0).toUpperCase() : "S"}
                                </Text>
                            </View>
                            <Text style={styles.name}>
                                {selectedAccount ? selectedAccount.account_holder : "Welcome"}
                            </Text>
                        </View>

                        <View style={styles.qrWrapper}>
                            {renderQr(220, 50, 10)}
                        </View>

                        <Text style={styles.subText}>Tap to view full QR code</Text>
                    </TouchableOpacity>

                    {/* Selector Box */}
                    <TouchableOpacity
                        style={styles.bankBox}
                        onPress={() => setDropdownOpen(!dropdownOpen)}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="card" size={20} color={colors.primary} />
                        <Text style={styles.bankText}>
                            GLB Pay {selectedAccount ? getLastFourDigits(selectedAccount.saving_number) : "XXXX"}
                        </Text>
                        <Ionicons name={dropdownOpen ? "chevron-up" : "chevron-down"} size={20} color={colors.ink} />
                    </TouchableOpacity>

                    {/* Inline Dropdown List with dynamic list rendering without braces */}
                    {dropdownOpen && (
                        <View style={styles.dropdownContainer}>
                            {accounts.length === 0 ? (
                                <View style={styles.dropdownEmpty}>
                                    <Text style={styles.dropdownEmptyText}>No accounts found</Text>
                                </View>
                            ) : (
                                accounts.map((item) => {
                                    const isSelected = selectedAccount && selectedAccount._id === item._id;
                                    return (
                                        <TouchableOpacity
                                            key={item._id}
                                            style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                                            onPress={() => {
                                                setSelectedAccount(item);
                                                setDropdownOpen(false);
                                            }}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.dropdownItemLeft}>
                                                <Ionicons name="card-outline" size={18} color={isSelected ? colors.primary : colors.muted} />
                                                <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>
                                                    GLB Pay - {getLastFourDigits(item.saving_number)} 
                                                </Text>
                                            </View>
                                            {isSelected && (
                                                <Ionicons name="checkmark" size={18} color={colors.primary} />
                                            )}
                                        </TouchableOpacity>
                                    );
                                })
                            )}
                        </View>
                    )}

                    {/* UPI ID Info Text */}
                    <Text style={styles.upiId}>
                        UPI ID: {getUpiId()} <Ionicons name="copy-outline" size={14} />
                    </Text>
                </View>

                {/* Bottom Actions */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.btnPrimary} onPress={onShare}>
                        <Ionicons name="share-social" size={20} color={colors.white} />
                        <Text style={styles.btnPrimaryText}> Share QR code</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnSecondary} onPress={() => router.push('/scan-qr')}>
                        <Ionicons name="qr-code-outline" size={20} color={colors.ink} />
                        <Text style={styles.btnSecondaryText}> Open scanner</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Full Screen QR Modal */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalQRWrapper}>
                                {renderQr(width * 0.75, 70, 15)}
                            </View>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.paper},
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.xl,
        marginTop: 40,
        marginBottom: 10
    },
    headerRight: {
        flexDirection: 'row',
        gap: 15
    },
    iconButton: {
       backgroundColor: colors.white,
       borderRadius: radius.pill,
        padding: spacing.sm
    },
    /* Original Screen Card Styling */
    card: {
       borderTopWidth: 4,
       borderTopColor: colors.accent,
       borderWidth: 1,
       borderColor: colors.line,
       shadowColor: colors.shadow,
       shadowOpacity: 0.06,
       shadowRadius: 10,
       elevation: 2,
        backgroundColor: colors.white,
        marginHorizontal: spacing.xl,
        marginTop: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.lg,
        alignItems: 'center'
    },
    cardUpperArea: {
        alignItems: 'center',
        width: '100%'
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xl
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center'
    },
    avatarText: {
        color: colors.white,
        fontWeight: 'bold'
    },
    name: {
       color: colors.deep,
       flexShrink: 1,
        fontSize: fontSizes.lead,
        fontWeight: '600',
        marginLeft: 15
    },
    qrWrapper: {
       borderWidth: 1,
       borderColor: colors.lavender,
        padding: 15,
        backgroundColor: colors.white,
        borderRadius: radius.lg,
        shadowColor: colors.shadow,
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5
    },
    subText: {
        fontSize: fontSizes.caption,
        color: colors.hint,
        marginTop: 15,
        marginBottom: spacing.xl,
        fontWeight: '500'
    },
    bankBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.lilac,
        padding: spacing.md,
        borderRadius: radius.md,
        marginBottom: 10,
        width: '100%',
        justifyContent: 'center'
    },
    bankText: {
       color: colors.primary,
        fontWeight: '700',
        marginHorizontal: 10
    },
    dropdownContainer: {
        width: '100%',
        backgroundColor: colors.white,
        borderRadius: 10,
        padding: 5,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: colors.line,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1
    },
    dropdownItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: 8,
    },
    dropdownItemSelected: {
        backgroundColor: colors.lilac,
    },
    dropdownItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1
    },
    dropdownItemText: {
        fontSize: fontSizes.body,
        color: colors.muted,
        fontWeight: '500',
        flex: 1
    },
    dropdownItemTextSelected: {
        color: colors.primary,
        fontWeight: '600'
    },
    dropdownEmpty: {
        padding: 15,
        alignItems: 'center'
    },
    dropdownEmptyText: {
        color: colors.hint,
        fontSize: fontSizes.small
    },
    upiId: {
        fontSize: fontSizes.small,
        color: colors.primary,
        marginTop: 5,
        marginBottom: 5
    },

    /* --- OFFSCREEN STYLING FOR SHARING (AS PER YOUR SCREENSHOT) --- */
    hiddenCaptureWrapper: {
        position: 'absolute',
        left: -9999, // Rendering layout off-screen strictly to capture it silently
        top: -9999,
        width: 410,
    },
    shareableCardContainer: {
        backgroundColor: colors.lilac, // Match screenshot background hue
        paddingVertical: 45,
        paddingHorizontal: 25,
        alignItems: 'center',
        width: 410,
    },
    shareHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 35,
        justifyContent: 'center',
        width: '100%'
    },
    shareAvatar: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center'
    },
    shareAvatarText: {
        color: colors.white,
        fontWeight: 'bold',
        fontSize: fontSizes.heading
    },
    shareName: {
        fontSize: 24,
        fontWeight: '500',
        color: colors.deep,
        marginLeft: spacing.md,
        textTransform: 'lowercase' // Matches your design aesthetic perfectly
    },
    whiteQRBox: {
        backgroundColor: colors.white,
        borderRadius: 28,
        paddingVertical: 35,
        paddingHorizontal: 30,
        alignItems: 'center',
        width: 360,
    },
    qrInner: {
        marginBottom: 25
    },
    cardUpiText: {
        fontSize: fontSizes.input,
        color: colors.muted,
        fontWeight: '500',
        letterSpacing: 0.5
    },
    scanToPayText: {
        fontSize: fontSizes.input,
        color: colors.muted,
        marginTop: 40,
        fontWeight: '400',
        letterSpacing: 0.3
    },

    /* Bottom Action Buttons */
    footer: {
        paddingHorizontal: spacing.xl,
        marginTop: 30,
        marginBottom: 30
    },
    btnPrimary: {
       minHeight: 52,
        flexDirection: 'row',
        backgroundColor: colors.primary,
        padding: 18,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 15
    },
    btnPrimaryText: {
        color: colors.white,
        fontWeight: '700',
        fontSize: fontSizes.input
    },
    btnSecondary: {
        flexDirection: 'row',
        backgroundColor: colors.lilac,
        padding: 18,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.lavender
    },
    btnSecondaryText: {
        color: colors.primary,
        fontWeight: '700',
        fontSize: fontSizes.input
    },
    modalContainer: {
        flex: 1,
        backgroundColor: colors.dark,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
    },
    modalQRWrapper: {
        padding: 25,
        backgroundColor: colors.white,
        borderRadius: 28,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.6,
        shadowRadius: 30,
        elevation: 15,
    },
});

export default QRPage;