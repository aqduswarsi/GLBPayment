import { colors, spacing, radius, fontSizes } from '../constants/theme';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, TextInput, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const BankTransfer = () => {
    const router = useRouter();
    const [internal, setInternal] = useState(false);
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
        if (!internal) {
            Alert.alert('External payments unavailable', 'Only GLB Pay accounts can receive transfers right now.');
            return;
        }
        if (!receiverName) {
            Alert.alert('Error', 'Please enter receiver\'s name');
            return;
        }

        Alert.alert(
            'Confirm Transfer',
            `Account: ${accountNumber}\nBank: GLB Pay\nName: ${receiverName}`,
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
                                destination: 'glb',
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
                        <Ionicons name="arrow-back" size={24} color={colors.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Bank transfer</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Bank Details Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Receiver's bank details</Text>

                    <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: internal }}
                        onPress={() => setInternal(!internal)}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                        <Ionicons name={internal ? 'checkbox' : 'square-outline'} size={24} color={colors.primary} />
                        <Text style={{ color: colors.primary, fontWeight: '700' }}>Recipient has a GLB Pay savings account</Text>
                    </TouchableOpacity>
                    {!internal && <Text style={styles.errorText}>External transfers are currently unavailable.</Text>}
                    {/* Account Number */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Bank account number</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter account number"
                            placeholderTextColor={colors.disabled}
                            value={accountNumber}
                            onChangeText={setAccountNumber}
                            keyboardType="numeric"
                            maxLength={18}
                        />
                    </View>

                    {!internal && <>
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
                                placeholderTextColor={colors.disabled}
                                value={ifscCode}
                                onChangeText={(text) => {
                                    setIfscCode(text.toUpperCase());
                                }}
                                autoCapitalize="characters"
                                maxLength={11}
                            />
                            {isLoading && (
                                <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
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
                            <MaterialCommunityIcons name="store" size={18} color={colors.primary} />
                            <Text style={styles.branchText}>{branchName}</Text>
                        </View>
                    )}

                    </>}
                    {/* Re-enter Account Number */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Re-enter bank account number</Text>
                        <TextInput
                            style={[styles.input, accountNumber !== reEnterAccount && reEnterAccount !== '' && styles.inputError]}
                            placeholder="Re-enter account number"
                            placeholderTextColor={colors.disabled}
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
                            placeholderTextColor={colors.disabled}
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
        backgroundColor: colors.paper,
    },
    header: {
       borderBottomLeftRadius: radius.lg,
       borderBottomRightRadius: radius.lg,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.lg,
        backgroundColor: colors.deep,
        borderBottomWidth: 0,
        borderBottomColor: colors.line,
    },
    backButton: {
       backgroundColor: colors.glass,
       borderRadius: radius.pill,
        padding: spacing.sm,
    },
    headerTitle: {
        fontSize: fontSizes.heading,
        fontWeight: '700',
        color: colors.white,
    },
    section: {
       borderWidth: 1,
       borderColor: colors.line,
        backgroundColor: colors.white,
        marginHorizontal: spacing.lg,
        marginTop: spacing.lg,
        padding: spacing.xl,
        borderRadius: radius.lg,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: fontSizes.lead,
        fontWeight: '700',
        color: colors.primary,
        marginBottom: spacing.xl,
    },
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        fontSize: fontSizes.small,
        color: colors.ink,
        fontWeight: '600',
        marginBottom: 6,
    },
    input: {
       minHeight: 52,
        backgroundColor: colors.paper,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        paddingVertical: spacing.md,
        fontSize: fontSizes.medium,
        color: colors.ink,
        borderWidth: 1,
        borderColor: colors.stroke,
    },
    inputError: {
        borderColor: colors.danger,
        borderWidth: 2,
    },
    inputSuccess: {
        borderColor: colors.success,
        borderWidth: 2,
    },
    errorText: {
        color: colors.danger,
        fontSize: fontSizes.caption,
        marginTop: spacing.xs,
        fontWeight: '500',
    },
    successText: {
        color: colors.success,
        fontSize: fontSizes.caption,
        marginTop: spacing.xs,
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
        backgroundColor: colors.peach,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: radius.md,
        marginTop: -8,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: colors.lilac,
    },
    branchText: {
        fontSize: fontSizes.small,
        color: colors.primary,
        fontWeight: '600',
        marginLeft: spacing.sm,
        flex: 1,
    },
    confirmButton: {
       minHeight: 52,
        backgroundColor: colors.primary,
        marginHorizontal: spacing.lg,
        marginTop: spacing.xl,
        paddingVertical: spacing.lg,
        borderRadius: radius.md,
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 6,
    },
    confirmButtonDisabled: {
        backgroundColor: colors.disabled,
        shadowOpacity: 0,
        elevation: 0,
    },
    confirmButtonText: {
        color: colors.white,
        fontSize: fontSizes.lead,
        fontWeight: '700',
    },
    confirmButtonTextDisabled: {
        color: colors.frost,
    },
    securityText: {
        fontSize: fontSizes.caption,
        color: colors.hint,
        textAlign: 'center',
        marginTop: spacing.lg,
        marginHorizontal: 30,
        lineHeight: 18,
    },
    poweredByContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.xl,
        paddingBottom: 30,
        backgroundColor: colors.clear,
    },
    poweredByText: {
        fontSize: fontSizes.caption,
        color: colors.hint,
        fontWeight: '500',
        marginRight: spacing.xs,
    },
    glbPayText: {
        fontSize: fontSizes.small,
        color: colors.primary,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});

export default BankTransfer;