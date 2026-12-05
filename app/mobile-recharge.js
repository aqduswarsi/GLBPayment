import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, TextInput, Alert, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const MobileRecharge = () => {
    const router = useRouter();
    const [mobileNumber, setMobileNumber] = useState('');
    const [amount, setAmount] = useState('');
    const [selectedOperator, setSelectedOperator] = useState('');
    const [utrNumber, setUtrNumber] = useState('');
    const [showHistory, setShowHistory] = useState(true);
    const [rechargeHistory, setRechargeHistory] = useState([
        { id: 1, number: '9876543210', operator: 'Airtel', amount: '199', date: 'Today, 10:30 AM', status: 'Success' },
        { id: 2, number: '9876543211', operator: 'Jio', amount: '299', date: 'Yesterday, 2:15 PM', status: 'Success' },
        { id: 3, number: '9876543212', operator: 'Vi', amount: '149', date: '2 days ago, 5:45 PM', status: 'Success' },
    ]);

    const operators = [
        { id: 'airtel', name: 'Airtel', icon: 'wifi' },
        { id: 'jio', name: 'Jio', icon: 'wifi' },
        { id: 'vi', name: 'Vi', icon: 'wifi' },
        { id: 'bsnl', name: 'BSNL', icon: 'wifi' },
        { id: 'idea', name: 'Idea', icon: 'wifi' },
        { id: 'vodafone', name: 'Vodafone', icon: 'wifi' },
        { id: 'reliance', name: 'Reliance', icon: 'wifi' },
        { id: 'tata', name: 'Tata Docomo', icon: 'wifi' },
        { id: 'mtnl', name: 'MTNL', icon: 'wifi' },
        { id: 'loop', name: 'Loop Mobile', icon: 'wifi' },
        { id: 'mts', name: 'MTS', icon: 'wifi' },
        { id: 'uninor', name: 'Uninor', icon: 'wifi' },
        { id: 'videocon', name: 'Videocon', icon: 'wifi' },
        { id: 'aircel', name: 'Aircel', icon: 'wifi' },
    ];

    const handleRecharge = () => {
        if (!mobileNumber) {
            Alert.alert('Error', 'Please enter mobile number');
            return;
        }
        if (mobileNumber.length < 10) {
            Alert.alert('Error', 'Please enter valid 10-digit mobile number');
            return;
        }
        if (!selectedOperator) {
            Alert.alert('Error', 'Please select operator');
            return;
        }
        if (!amount || parseFloat(amount) <= 0) {
            Alert.alert('Error', 'Please enter valid amount');
            return;
        }
        if (!utrNumber) {
            Alert.alert('Error', 'Please enter UTR number');
            return;
        }
        if (utrNumber.length < 6) {
            Alert.alert('Error', 'Please enter valid UTR number (minimum 6 digits)');
            return;
        }

        Alert.alert(
            'Confirm Recharge',
            `Mobile: ${mobileNumber}\nOperator: ${selectedOperator}\nAmount: ₹${amount}\nUTR: ${utrNumber}`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Recharge',
                    onPress: () => {
                        const newHistory = {
                            id: Date.now(),
                            number: mobileNumber,
                            operator: selectedOperator,
                            amount: amount,
                            date: 'Just now',
                            status: 'Success',
                            utr: utrNumber
                        };
                        setRechargeHistory([newHistory, ...rechargeHistory]);

                        Alert.alert('Success', 'Mobile recharge successful!');
                        setMobileNumber('');
                        setAmount('');
                        setSelectedOperator('');
                        setUtrNumber('');
                        router.back();
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#000" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Mobile Recharge</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Main Card */}
                <View style={styles.card}>
                    {/* Mobile Number Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Mobile Number</Text>
                        <View style={styles.inputContainer}>
                            <View style={styles.countryCode}>
                                <Text style={styles.countryCodeText}>+91</Text>
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter mobile number"
                                placeholderTextColor="#999"
                                value={mobileNumber}
                                onChangeText={setMobileNumber}
                                keyboardType="numeric"
                                maxLength={10}
                            />
                        </View>
                    </View>

                    {/* Operator Selection */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Select Operator</Text>
                        <View style={styles.operatorContainer}>
                            {operators.map((op) => (
                                <TouchableOpacity
                                    key={op.id}
                                    style={[
                                        styles.operatorBtn,
                                        selectedOperator === op.name && styles.operatorBtnActive
                                    ]}
                                    onPress={() => setSelectedOperator(op.name)}
                                >
                                    <View style={[styles.operatorIcon, selectedOperator === op.name && styles.operatorIconActive]}>
                                        <MaterialCommunityIcons
                                            name={op.icon}
                                            size={20}
                                            color={selectedOperator === op.name ? '#fff' : '#1C3383'}
                                        />
                                    </View>
                                    <Text style={[
                                        styles.operatorName,
                                        selectedOperator === op.name && styles.operatorNameActive
                                    ]}>
                                        {op.name}
                                    </Text>
                                    {selectedOperator === op.name && (
                                        <Ionicons name="checkmark-circle" size={14} color="#4CAF50" style={styles.checkIcon} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Amount Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Amount (₹)</Text>
                        <View style={styles.amountContainer}>
                            <Text style={styles.currencySymbol}>₹</Text>
                            <TextInput
                                style={styles.amountInput}
                                placeholder="Enter amount"
                                placeholderTextColor="#999"
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                            />
                        </View>
                        <View style={styles.quickAmounts}>
                            {['49', '99', '199', '299', '499', '999'].map((amt) => (
                                <TouchableOpacity
                                    key={amt}
                                    style={[styles.quickAmountBtn, amount === amt && styles.quickAmountBtnActive]}
                                    onPress={() => setAmount(amt)}
                                >
                                    <Text style={[styles.quickAmountText, amount === amt && styles.quickAmountTextActive]}>
                                        ₹{amt}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* UTR Number - Required */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>UTR Number <Text style={styles.requiredStar}>*</Text></Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter UTR number"
                            placeholderTextColor="#999"
                            value={utrNumber}
                            onChangeText={setUtrNumber}
                            keyboardType="numeric"
                            maxLength={12}
                        />
                        <Text style={styles.helperText}>UTR (Unique Transaction Reference) number is required</Text>
                    </View>

                    {/* Recharge Button */}
                    <TouchableOpacity
                        style={[
                            styles.rechargeButton,
                            (!mobileNumber || !selectedOperator || !amount || !utrNumber) && styles.rechargeButtonDisabled
                        ]}
                        onPress={handleRecharge}
                        disabled={!mobileNumber || !selectedOperator || !amount || !utrNumber}
                    >
                        <Text style={styles.rechargeButtonText}>Recharge Now</Text>
                        <Ionicons name="arrow-forward" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* History Section */}
                {showHistory && rechargeHistory.length > 0 && (
                    <View style={styles.historySection}>
                        <View style={styles.historyHeader}>
                            <Text style={styles.historyTitle}>Recharge History</Text>
                            <TouchableOpacity>
                                <Text style={styles.viewAllText}>View All</Text>
                            </TouchableOpacity>
                        </View>

                        {rechargeHistory.slice(0, 3).map((item) => (
                            <View key={item.id} style={styles.historyItem}>
                                <View style={styles.historyLeft}>
                                    <View style={styles.historyIcon}>
                                        <MaterialCommunityIcons name="cellphone" size={20} color="#1C3383" />
                                    </View>
                                    <View>
                                        <Text style={styles.historyNumber}>{item.number}</Text>
                                        <Text style={styles.historyOperator}>{item.operator}</Text>
                                    </View>
                                </View>
                                <View style={styles.historyRight}>
                                    <Text style={styles.historyAmount}>₹{item.amount}</Text>
                                    <Text style={styles.historyDate}>{item.date}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}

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
    scrollContent: {
        paddingTop: 10,
        paddingBottom: 20,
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
        marginBottom: 5,
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
    },
    card: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 10,
        padding: 20,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
        marginBottom: 8,
    },
    requiredStar: {
        color: '#FF4444',
        fontWeight: '700',
    },
    helperText: {
        fontSize: 11,
        color: '#888',
        marginTop: 4,
        fontStyle: 'italic',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        overflow: 'hidden',
    },
    countryCode: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        backgroundColor: '#f0f0f0',
        borderRightWidth: 1,
        borderRightColor: '#e0e0e0',
    },
    countryCodeText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000',
    },
    input: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: '#000',
        backgroundColor: '#f8f9fa',
    },
    operatorContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    operatorBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        backgroundColor: '#f8f9fa',
        marginRight: 6,
        marginBottom: 6,
        position: 'relative',
    },
    operatorBtnActive: {
        borderColor: '#1C3383',
        backgroundColor: 'rgba(28, 51, 131, 0.06)',
    },
    operatorIcon: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(28, 51, 131, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 6,
    },
    operatorIconActive: {
        backgroundColor: '#1C3383',
    },
    operatorName: {
        fontSize: 13,
        fontWeight: '500',
        color: '#666',
    },
    operatorNameActive: {
        color: '#1C3383',
        fontWeight: '600',
    },
    checkIcon: {
        marginLeft: 4,
    },
    amountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        paddingHorizontal: 14,
    },
    currencySymbol: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1C3383',
        marginRight: 8,
    },
    amountInput: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
        color: '#000',
    },
    quickAmounts: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 10,
        gap: 6,
    },
    quickAmountBtn: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        backgroundColor: '#f8f9fa',
    },
    quickAmountBtnActive: {
        borderColor: '#1C3383',
        backgroundColor: 'rgba(28, 51, 131, 0.06)',
    },
    quickAmountText: {
        fontSize: 13,
        color: '#666',
        fontWeight: '500',
    },
    quickAmountTextActive: {
        color: '#1C3383',
        fontWeight: '600',
    },
    rechargeButton: {
        flexDirection: 'row',
        backgroundColor: '#1C3383',
        paddingVertical: 16,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
        shadowColor: '#1C3383',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 6,
    },
    rechargeButtonDisabled: {
        backgroundColor: '#999',
        shadowOpacity: 0,
        elevation: 0,
    },
    rechargeButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
        marginRight: 10,
    },
    historySection: {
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
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    historyTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
    },
    viewAllText: {
        fontSize: 13,
        color: '#1C3383',
        fontWeight: '500',
    },
    historyItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    historyLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    historyIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(28, 51, 131, 0.06)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    historyNumber: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000',
    },
    historyOperator: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
    historyRight: {
        alignItems: 'flex-end',
    },
    historyAmount: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1C3383',
    },
    historyDate: {
        fontSize: 11,
        color: '#888',
        marginTop: 2,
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

export default MobileRecharge;