import React, { useState, useEffect, useRef } from 'react';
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
    ActivityIndicator,
    ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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

    // Dynamic QR & UPI Data Handler
    const getUpiId = () => {
        if (selectedAccount && selectedAccount.upiIds && selectedAccount.upiIds.length > 0) {
            return selectedAccount.upiIds[0];
        }
        return "example@glbpay"; // Backup UPI ID
    };

    const getUpiData = () => {
        const upiId = getUpiId();
        const name = selectedAccount ? selectedAccount.account_holder : "Welcome User";
        return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&cu=INR`;
    };

    // Share action captures the beautiful layout cleanly
    const onShare = async () => {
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

    // Load API Data on Component Mount
    useEffect(() => {
        OnTake();
    }, []);

    const OnTake = async () => {
        try {
            setLoading(true);
            const token = await SecureStore.getItemAsync('user_token');

            const getData = await fetch(`https://glbpay-master.onrender.com/api/app/get-all-active-upi`, {
                method: "GET",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const getFinalDataActiveUpi = await getData.json();

            if (getFinalDataActiveUpi && getFinalDataActiveUpi.data && getFinalDataActiveUpi.data.length > 0) {
                setAccounts(getFinalDataActiveUpi.data);
                setSelectedAccount(getFinalDataActiveUpi.data[0]); // Default select first account
            }
        } catch (error) {
            Alert.alert(`Somethings went wrong !`);
        } finally {
            setLoading(false);
        }
    };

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
                                <QRCode
                                    value={getUpiData()}
                                    size={230}
                                    logo={require('../assets/icon.png')}
                                    logoSize={55}
                                    logoBackgroundColor='white'
                                    logoBorderRadius={12}
                                />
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
                        <Ionicons name="arrow-back" size={26} color="#000" />
                    </TouchableOpacity>

                    <View style={styles.headerRight}>
                        <TouchableOpacity onPress={() => Alert.alert("Download", "QR Downloaded!")} style={styles.iconButton}>
                            <Ionicons name="download-outline" size={26} color="#000" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.iconButton}>
                            <Ionicons name="ellipsis-vertical" size={26} color="#000" />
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

                        {loading ? (
                            <View style={[styles.qrWrapper, { justifyContent: 'center', alignItems: 'center', width: 250, height: 250 }]}>
                                <ActivityIndicator size="large" color="#0A58CA" />
                            </View>
                        ) : (
                            <View style={styles.qrWrapper}>
                                <QRCode
                                    value={getUpiData()}
                                    size={220}
                                    logo={require('../assets/icon.png')}
                                    logoSize={50}
                                    logoBackgroundColor='white'
                                    logoBorderRadius={10}
                                />
                            </View>
                        )}

                        <Text style={styles.subText}>Tap to view full QR code</Text>
                    </TouchableOpacity>

                    {/* Selector Box */}
                    <TouchableOpacity
                        style={styles.bankBox}
                        onPress={() => setDropdownOpen(!dropdownOpen)}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="card" size={20} color="#0A58CA" />
                        <Text style={styles.bankText}>
                            GLB Pay {selectedAccount ? getLastFourDigits(selectedAccount.saving_number) : "XXXX"}
                        </Text>
                        <Ionicons name={dropdownOpen ? "chevron-up" : "chevron-down"} size={20} color="#000" />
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
                                                <Ionicons name="card-outline" size={18} color={isSelected ? "#0A58CA" : "#666"} />
                                                <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>
                                                    GLB Pay - {getLastFourDigits(item.saving_number)} 
                                                </Text>
                                            </View>
                                            {isSelected && (
                                                <Ionicons name="checkmark" size={18} color="#0A58CA" />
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
                        <Ionicons name="share-social" size={20} color="#fff" />
                        <Text style={styles.btnPrimaryText}> Share QR code</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnSecondary} onPress={() => router.push('/scan-qr')}>
                        <Ionicons name="qr-code-outline" size={20} color="#000" />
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
                                <QRCode
                                    value={getUpiData()}
                                    size={width * 0.75}
                                    logo={require('../assets/icon.png')}
                                    logoSize={70}
                                    logoBackgroundColor='white'
                                    logoBorderRadius={15}
                                />
                            </View>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#E0E0E0' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 40,
        marginBottom: 10
    },
    headerRight: {
        flexDirection: 'row',
        gap: 15
    },
    iconButton: {
        padding: 5
    },
    /* Original Screen Card Styling */
    card: {
        backgroundColor: '#F8F9FA',
        marginHorizontal: 20,
        marginTop: 20,
        padding: 25,
        borderRadius: 20,
        alignItems: 'center'
    },
    cardUpperArea: {
        alignItems: 'center',
        width: '100%'
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#673AB7',
        alignItems: 'center',
        justifyContent: 'center'
    },
    avatarText: {
        color: '#fff',
        fontWeight: 'bold'
    },
    name: {
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 15
    },
    qrWrapper: {
        padding: 15,
        backgroundColor: '#fff',
        borderRadius: 15,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5
    },
    subText: {
        fontSize: 12,
        color: '#888',
        marginTop: 15,
        marginBottom: 20,
        fontWeight: '500'
    },
    bankBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EDF2F7',
        padding: 12,
        borderRadius: 10,
        marginBottom: 10,
        width: '100%',
        justifyContent: 'center'
    },
    bankText: {
        fontWeight: '700',
        marginHorizontal: 10
    },
    dropdownContainer: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        padding: 5,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1
    },
    dropdownItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 8,
    },
    dropdownItemSelected: {
        backgroundColor: '#F0F5FF',
    },
    dropdownItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1
    },
    dropdownItemText: {
        fontSize: 14,
        color: '#4A5568',
        fontWeight: '500',
        flex: 1
    },
    dropdownItemTextSelected: {
        color: '#0A58CA',
        fontWeight: '600'
    },
    dropdownEmpty: {
        padding: 15,
        alignItems: 'center'
    },
    dropdownEmptyText: {
        color: '#A0AEC0',
        fontSize: 13
    },
    upiId: {
        fontSize: 13,
        color: '#666',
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
        backgroundColor: '#EDF2F7', // Match screenshot background hue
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
        backgroundColor: '#1E293B',
        alignItems: 'center',
        justifyContent: 'center'
    },
    shareAvatarText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 20
    },
    shareName: {
        fontSize: 24,
        fontWeight: '500',
        color: '#1E293B',
        marginLeft: 12,
        textTransform: 'lowercase' // Matches your design aesthetic perfectly
    },
    whiteQRBox: {
        backgroundColor: '#FFFFFF',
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
        fontSize: 16,
        color: '#4A5568',
        fontWeight: '500',
        letterSpacing: 0.5
    },
    scanToPayText: {
        fontSize: 16,
        color: '#4A5568',
        marginTop: 40,
        fontWeight: '400',
        letterSpacing: 0.3
    },

    /* Bottom Action Buttons */
    footer: {
        paddingHorizontal: 20,
        marginTop: 30,
        marginBottom: 30
    },
    btnPrimary: {
        flexDirection: 'row',
        backgroundColor: '#0A58CA',
        padding: 18,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 15
    },
    btnPrimaryText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 16
    },
    btnSecondary: {
        flexDirection: 'row',
        backgroundColor: 'transparent',
        padding: 18,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#000'
    },
    btnSecondaryText: {
        color: '#000',
        fontWeight: '700',
        fontSize: 16
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.92)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    modalQRWrapper: {
        padding: 25,
        backgroundColor: '#fff',
        borderRadius: 28,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.6,
        shadowRadius: 30,
        elevation: 15,
    },
});

export default QRPage;