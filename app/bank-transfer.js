import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, TextInput, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const BankTransfer = () => {
    const router = useRouter();
    const [accountNumber, setAccountNumber] = useState('');
    const [reEnterAccount, setReEnterAccount] = useState('');
    const [ifscCode, setIfscCode] = useState('');
    const [receiverName, setReceiverName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showBranch, setShowBranch] = useState(false);
    const [branchName, setBranchName] = useState('');
    const [isValidIFSC, setIsValidIFSC] = useState(false);
    const [timer, setTimer] = useState(null);

    // Auto-fetch IFSC details when user types IFSC code
    useEffect(() => {
        if (ifscCode.length === 11) {
            if (timer) {
                clearTimeout(timer);
            }
            const newTimer = setTimeout(() => {
                fetchIFSCDetails();
            }, 500);
            setTimer(newTimer);
        } else {
            setShowBranch(false);
            setBranchName('');
            setIsValidIFSC(false);
        }

        return () => {
            if (timer) {
                clearTimeout(timer);
            }
        };
    }, [ifscCode]);

    const fetchIFSCDetails = async () => {
        if (ifscCode.length < 11) {
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`https://ifsc.razorpay.com/${ifscCode.toUpperCase()}`);
            const data = await response.json();

            if (data && data.IFSC) {
                setBranchName(data.BRANCH || '');
                setShowBranch(true);
                setIsValidIFSC(true);
            } else {
                setShowBranch(false);
                setBranchName('');
                setIsValidIFSC(false);
            }
        } catch (error) {
            setShowBranch(false);
            setBranchName('');
            setIsValidIFSC(false);
        } finally {
            setIsLoading(false);
        }
    };

    const handleConfirm = () => {
        if (!accountNumber) {
            Alert.alert('Error', 'Please enter bank account number');
            return;
        }
        if (accountNumber.length < 6) {
            Alert.alert('Error', 'Please enter valid account number');
            return;
        }
        if (accountNumber !== reEnterAccount) {
            Alert.alert('Error', 'Account numbers do not match');
            return;
        }
        if (!ifscCode) {
            Alert.alert('Error', 'Please enter IFSC code');
            return;
        }
        if (ifscCode.length < 11) {
            Alert.alert('Error', 'Please enter valid IFSC code');
            return;
        }
        if (!isValidIFSC) {
            Alert.alert('Error', 'Please enter a valid IFSC code');
            return;
        }
        if (!receiverName) {
            Alert.alert('Error', 'Please enter receiver\'s name');
            return;
        }

        Alert.alert(
            'Confirm Transfer',
            `Account: ${accountNumber}\nIFSC: ${ifscCode}\nBranch: ${branchName || 'N/A'}\nName: ${receiverName}`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm', onPress: () => {
                        // 🟢 Yahan flowType: 'bank' ke saath explicit values pass ho rahi hain upi-screen ke liye
                        router.push({
                            pathname: '/upi-screen',
                            params: {
                                flowType: 'bank',
                                upiData: accountNumber, // Account number mapping if upiData fallback needed
                                accountNumber: accountNumber,
                                ifscCode: ifscCode,
                                branchName: branchName || 'N/A',
                                receiverName: receiverName.trim()
                            }
                        });
                    }
                }
            ]
        );
    };

    const isFormValid = () => {
        return (
            accountNumber.length >= 6 &&
            accountNumber === reEnterAccount &&
            reEnterAccount.length >= 6 &&
            ifscCode.length === 11 &&
            isValidIFSC &&
            receiverName.trim().length > 0
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#000" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Bank transfer</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Bank Details Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Receiver's bank details</Text>

                    {/* Account Number */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Bank account number</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter account number"
                            placeholderTextColor="#999"
                            value={accountNumber}
                            onChangeText={setAccountNumber}
                            keyboardType="numeric"
                            maxLength={18}
                        />
                    </View>

                    {/* IFSC Code */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>IFSC code</Text>
                        <View style={styles.ifscContainer}>
                            <TextInput
                                style={[
                                    styles.input,
                                    styles.ifscInput,
                                    ifscCode.length === 11 && !isValidIFSC && styles.inputError,
                                    ifscCode.length === 11 && isValidIFSC && styles.inputSuccess
                                ]}
                                placeholder="Enter IFSC code"
                                placeholderTextColor="#999"
                                value={ifscCode}
                                onChangeText={(text) => {
                                    setIfscCode(text.toUpperCase());
                                }}
                                autoCapitalize="characters"
                                maxLength={11}
                            />
                            {isLoading && (
                                <ActivityIndicator size="small" color="#1C3383" style={styles.loader} />
                            )}
                        </View>
                        {ifscCode.length === 11 && !isValidIFSC && !isLoading && (
                            <Text style={styles.errorText}>Invalid IFSC code</Text>
                        )}
                        {ifscCode.length === 11 && isValidIFSC && !isLoading && (
                            <Text style={styles.successText}>✓ Valid IFSC code</Text>
                        )}
                    </View>

                    {/* Branch Name */}
                    {showBranch && branchName && (
                        <View style={styles.branchContainer}>
                            <MaterialCommunityIcons name="store" size={18} color="#1C3383" />
                            <Text style={styles.branchText}>{branchName}</Text>
                        </View>
                    )}

                    {/* Re-enter Account Number */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Re-enter bank account number</Text>
                        <TextInput
                            style={[styles.input, accountNumber !== reEnterAccount && reEnterAccount !== '' && styles.inputError]}
                            placeholder="Re-enter account number"
                            placeholderTextColor="#999"
                            value={reEnterAccount}
                            onChangeText={setReEnterAccount}
                            keyboardType="numeric"
                            maxLength={18}
                        />
                        {accountNumber !== reEnterAccount && reEnterAccount !== '' && (
                            <Text style={styles.errorText}>Bank account number does not match</Text>
                        )}
                    </View>

                    {/* Receiver's Name */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Receiver's name</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter receiver's name"
                            placeholderTextColor="#999"
                            value={receiverName}
                            onChangeText={setReceiverName}
                        />
                    </View>
                </View>

                {/* Confirm Button */}
                <TouchableOpacity
                    style={[styles.confirmButton, !isFormValid() && styles.confirmButtonDisabled]}
                    onPress={handleConfirm}
                    disabled={!isFormValid()}
                >
                    <Text style={[styles.confirmButtonText, !isFormValid() && styles.confirmButtonTextDisabled]}>
                        Confirm
                    </Text>
                </TouchableOpacity>

                {/* Security Info */}
                <Text style={styles.securityText}>
                    This information will be securely saved as per Google Pay Terms of Service and Privacy Policy
                </Text>

                {/* Powered by */}
                <View style={styles.poweredByContainer}>
                    <Text style={styles.poweredByText}>Powered by</Text>
                    <Text style={styles.glbPayText}>GLB Pay</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
    },
    section: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 16,
        padding: 20,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
        marginBottom: 20,
    },
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        fontSize: 13,
        color: '#666',
        fontWeight: '500',
        marginBottom: 6,
    },
    input: {
        backgroundColor: '#f8f9fa',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: '#000',
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    inputError: {
        borderColor: '#FF4444',
        borderWidth: 2,
    },
    inputSuccess: {
        borderColor: '#4CAF50',
        borderWidth: 2,
    },
    errorText: {
        color: '#FF4444',
        fontSize: 12,
        marginTop: 4,
        fontWeight: '500',
    },
    successText: {
        color: '#4CAF50',
        fontSize: 12,
        marginTop: 4,
        fontWeight: '500',
    },
    ifscContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    ifscInput: {
        flex: 1,
    },
    loader: {
        marginLeft: 10,
    },
    branchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(28, 51, 131, 0.06)',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 10,
        marginTop: -8,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(28, 51, 131, 0.1)',
    },
    branchText: {
        fontSize: 13,
        color: '#1C3383',
        fontWeight: '600',
        marginLeft: 8,
        flex: 1,
    },
    confirmButton: {
        backgroundColor: '#1C3383',
        marginHorizontal: 16,
        marginTop: 20,
        paddingVertical: 16,
        borderRadius: 30,
        alignItems: 'center',
        shadowColor: '#1C3383',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 6,
    },
    confirmButtonDisabled: {
        backgroundColor: '#999',
        shadowOpacity: 0,
        elevation: 0,
    },
    confirmButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    confirmButtonTextDisabled: {
        color: 'rgba(255,255,255,0.6)',
    },
    securityText: {
        fontSize: 12,
        color: '#888',
        textAlign: 'center',
        marginTop: 16,
        marginHorizontal: 30,
        lineHeight: 18,
    },
    poweredByContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
        paddingBottom: 30,
        backgroundColor: 'transparent',
    },
    poweredByText: {
        fontSize: 12,
        color: '#888',
        fontWeight: '500',
        marginRight: 4,
    },
    glbPayText: {
        fontSize: 13,
        color: '#1C3383',
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});

export default BankTransfer;