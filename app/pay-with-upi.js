import { colors, spacing, radius, fontSizes } from '../constants/theme';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, TextInput, Alert, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const PayWithUpi = () => {
    const router = useRouter();
    const [upiId, setUpiId] = useState('');
    const [isFocused, setIsFocused] = useState(false);

    const handlePay = () => {
        if (upiId.trim()) {
            // Validate UPI ID format (basic validation)
            const upiRegex = /^[a-zA-Z0-9.\-_]+@[a-zA-Z]+$/;
            if (upiRegex.test(upiId.trim())) {
                router.push({
                    pathname: '/upi-screen',
                    params: {
                        upiData: upiId.trim(),
                        flowType: 'upi' 
                    }
                });
            } else {
                Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID (e.g., example@glbpay)');
            }
        } else {
            Alert.alert('Error', 'Please enter a UPI ID');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color={colors.white} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Pay with UPI ID</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {/* Main Content */}
                    <View style={styles.content}>
                        {/* Icon */}
                        <View style={styles.iconContainer}>
                            <MaterialCommunityIcons name="account-outline" size={60} color={colors.primary} />
                        </View>

                        <Text style={styles.title}>Enter UPI ID</Text>
                        <Text style={styles.subtitle}>Enter the UPI ID you want to pay to</Text>

                        {/* Input Field */}
                        <View style={[styles.inputContainer, isFocused && styles.inputContainerFocused]}>
                            <MaterialCommunityIcons name="account" size={22} color={colors.primary} />
                            <TextInput
                                style={styles.input}
                                placeholder="example@glbpay"
                                placeholderTextColor={colors.disabled}
                                value={upiId}
                                onChangeText={setUpiId}
                                onFocus={() => setIsFocused(true)}
                                onBlur={() => setIsFocused(false)}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="email-address"
                                returnKeyType="done"
                                onSubmitEditing={handlePay}
                            />
                            {upiId.length > 0 && (
                                <TouchableOpacity onPress={() => setUpiId('')}>
                                    <Ionicons name="close-circle" size={20} color={colors.disabled} />
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Pay Button */}
                        <TouchableOpacity
                            style={[styles.payButton, (!upiId.trim()) && styles.payButtonDisabled]}
                            onPress={handlePay}
                            disabled={!upiId.trim()}
                        >
                            <Text style={styles.payButtonText}>Pay Now</Text>
                            <Ionicons name="arrow-forward" size={24} color={colors.white} />
                        </TouchableOpacity>
                    </View>

                    {/* Powered by GLB Pay */}
                    <View style={styles.poweredByContainer}>
                        <Text style={styles.poweredByText}>Powered by</Text>
                        <Text style={styles.glbPayText}>GLB Pay</Text>
                    </View>
                </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.white,
    },
    keyboardView: {
        flex: 1,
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
    content: {
        flex: 1,
        paddingHorizontal: spacing.xxl,
        paddingTop: 48,
        alignItems: 'center',
    },
    iconContainer: {
        width: 88,
        height: 88,
        borderRadius: radius.xl,
        backgroundColor: colors.peach,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xl,
    },
    title: {
        fontSize: fontSizes.title,
        fontWeight: '700',
        color: colors.deep,
        marginBottom: spacing.sm,
    },
    subtitle: {
        fontSize: fontSizes.body,
        color: colors.muted,
        marginBottom: 30,
        textAlign: 'center',
    },
    inputContainer: {
       minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.paper,
        borderRadius: radius.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
        width: '100%',
        borderWidth: 1,
        borderColor: colors.stroke,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        marginBottom: 40, // Added margin bottom since examples are removed
    },
    inputContainerFocused: {
       backgroundColor: colors.lilac,
        borderColor: colors.primary,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    input: {
        flex: 1,
        fontSize: fontSizes.input,
        color: colors.ink,
        paddingVertical: 14,
        paddingHorizontal: 10,
    },
    payButton: {
       minHeight: 52,
        flexDirection: 'row',
        backgroundColor: colors.primary,
        paddingHorizontal: 40,
        paddingVertical: spacing.lg,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    payButtonDisabled: {
        backgroundColor: colors.disabled,
        shadowOpacity: 0,
        elevation: 0,
    },
    payButtonText: {
        color: colors.white,
        fontSize: fontSizes.lead,
        fontWeight: '700',
        marginRight: 10,
    },
    poweredByContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 15,
        paddingBottom: spacing.xl,
        backgroundColor: colors.paper,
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

export default PayWithUpi;