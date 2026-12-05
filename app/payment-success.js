import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TouchableOpacity,
    Dimensions,
    Platform,
    ScrollView,
    Animated
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const PaymentSuccessScreen = () => {
    const router = useRouter();

    // 🌟 BLINKING & PULSE ANIMATION VALUE
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    const {
        amount = '0.00',
        merchantName = 'Verified Merchant',
        receiverUpiId = '',
        senderUpiId = '',
        senderBankName = 'GLB Pay Savings Account',
        receiverBankName = 'Receiver Bank Account',
        transactionId = `GLB${Math.floor(1000000000 + Math.random() * 9000000000)}`
    } = useLocalSearchParams();

    // 🌟 ANIMATION TRIGGER: Screen par aate hi continuous loop chalega
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scaleAnim, {
                    toValue: 1.1,
                    duration: 600,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 0.9,
                    duration: 600,
                    useNativeDriver: true,
                })
            ])
        ).start();
    }, []);

    const getCurrentDateTime = () => {
        const date = new Date();
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: true };
        return `${date.toLocaleDateString('en-IN', options)}, ${date.toLocaleTimeString('en-IN', timeOptions)}`;
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

                {/* --- 🌟 HEADER: ANIMATED SUCCESS TICK & AMOUNT --- */}
                <View style={styles.successHeaderCard}>

                    {/* Yahan par pulse animation lagayi hai green ring par */}
                    <Animated.View style={[styles.iconOutlineRing, { transform: [{ scale: scaleAnim }] }]}>
                        <View style={styles.iconInnerCircle}>
                            <Ionicons name="checkmark-done" size={48} color="#FFF" />
                        </View>
                    </Animated.View>

                    <Text style={styles.successHeadingText}>Payment Successful</Text>
                    <Text style={styles.dateTimeText}>{getCurrentDateTime()}</Text>

                    <View style={styles.amountContainer}>
                        <Text style={styles.currencyLabel}>₹</Text>
                        <Text style={styles.amountValueText}>
                            {parseFloat(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Text>
                    </View>
                </View>

                {/* --- 💸 VISUAL FLOW: DEBIT TO CREDIT TIMELINE --- */}
                <View style={styles.flowCardWrapper}>
                    <Text style={styles.sectionTitle}>Money Movement</Text>
                    <View style={styles.dividerLine} />

                    {/* 1. DEBITED NODE */}
                    <View style={styles.flowRow}>
                        <View style={styles.leftTimelineAxis}>
                            <View style={[styles.timelineDot, { backgroundColor: '#FF3B30' }]}>
                                <Ionicons name="arrow-up-outline" size={14} color="#FFF" />
                            </View>
                            <View style={styles.timelineLineLink} />
                        </View>
                        <View style={styles.flowContentBlock}>
                            <Text style={styles.flowLabelTextText}>DEBITED FROM</Text>
                            <Text style={styles.flowAccountTitle}>{senderBankName}</Text>
                            <Text style={styles.flowSubText}>{senderUpiId || 'GLB Pay Internal Source'}</Text>
                        </View>
                        <Text style={styles.debitAmountText}>-₹{parseFloat(amount).toFixed(2)}</Text>
                    </View>

                    {/* 2. SECURE INTERMEDIARY NODE */}
                    <View style={styles.flowRow}>
                        <View style={styles.leftTimelineAxis}>
                            <View style={[styles.timelineDot, { backgroundColor: '#1C3383' }]}>
                                <Ionicons name="shield-checkmark" size={12} color="#FFF" />
                            </View>
                            <View style={styles.timelineLineLink} />
                        </View>
                        <View style={styles.flowContentBlock}>
                            <Text style={styles.flowLabelTextText}>PROCESSED SECURELY</Text>
                            <Text style={styles.flowAccountTitle}>GLB Pay Secure Gateway</Text>
                            <Text style={styles.flowSubText}>Encrypted Bank Node Settlement</Text>
                        </View>
                    </View>

                    {/* 3. CREDITED NODE */}
                    <View style={[styles.flowRow, { marginBottom: 5 }]}>
                        <View style={styles.leftTimelineAxis}>
                            <View style={[styles.timelineDot, { backgroundColor: '#00C853' }]}>
                                <Ionicons name="arrow-down-outline" size={14} color="#FFF" />
                            </View>
                        </View>
                        <View style={styles.flowContentBlock}>
                            <Text style={styles.flowLabelTextText}>CREDITED TO</Text>
                            <Text style={styles.flowAccountTitle}>{merchantName}</Text>
                            <Text style={styles.flowSubText}>{receiverUpiId || receiverBankName}</Text>
                        </View>
                        <Text style={styles.creditAmountText}>+₹{parseFloat(amount).toFixed(2)}</Text>
                    </View>
                </View>

                {/* --- 📊 METADATA SUMMARY DETAILS --- */}
                <View style={styles.detailsCardWrapper}>
                    <View style={styles.flatRowInfo}>
                        <Text style={styles.flatLabel}>Transaction ID</Text>
                        <Text style={styles.flatValue}>{transactionId}</Text>
                    </View>

                    <View style={styles.flatRowInfo}>
                        <Text style={styles.flatLabel}>Payment Status</Text>
                        <View style={styles.statusPillBadge}>
                            <Text style={styles.statusPillText}>SUCCESS</Text>
                        </View>
                    </View>
                </View>

                {/* --- BRAND FOOTER --- */}
                <View style={styles.secureBrandingWrapper}>
                    <Ionicons name="shield-checkmark" size={16} color="#777" />
                    <Text style={styles.secureBrandingText}>100% Encrypted Payment via GLB Pay</Text>
                </View>

            </ScrollView>

            {/* ACTION FOOTER BUTTON */}
            <View style={styles.actionFixedBottomContainer}>
                <TouchableOpacity
                    style={styles.doneActionButton}
                    onPress={() => router.replace('/(tabs)')}
                >
                    <Text style={styles.doneActionText}>Done</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    scrollContainer: { paddingBottom: 130, alignItems: 'center' },

    // Header Style
    successHeaderCard: { width: '100%', backgroundColor: '#FFF', borderBottomLeftRadius: 36, borderBottomRightRadius: 36, paddingTop: Platform.OS === 'ios' ? 20 : 50, paddingBottom: 35, alignItems: 'center', elevation: 3, shadowColor: '#1C3383', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 10 },
    iconOutlineRing: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F8EE', justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
    iconInnerCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#00C853', justifyContent: 'center', alignItems: 'center', elevation: 4, shadowColor: '#00C853', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 5 },
    successHeadingText: { fontSize: 23, fontWeight: '700', color: '#1E293B', letterSpacing: 0.2 },
    dateTimeText: { fontSize: 13, color: '#64748B', marginTop: 5, fontWeight: '500' },
    amountContainer: { flexDirection: 'row', alignItems: 'baseline', marginTop: 20, backgroundColor: '#F1F5F9', paddingHorizontal: 26, paddingVertical: 12, borderRadius: 20 },
    currencyLabel: { fontSize: 24, fontWeight: '700', color: '#1C3383', marginRight: 3 },
    amountValueText: { fontSize: 34, fontWeight: '800', color: '#1C3383', letterSpacing: 0.3 },

    // Money Movement Flow Card Styles
    flowCardWrapper: { width: width * 0.92, backgroundColor: '#FFF', borderRadius: 24, marginTop: 20, padding: 20, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6 },
    sectionTitle: { fontSize: 13, fontWeight: '700', color: '#64748B', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12 },
    dividerLine: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 18 },

    flowRow: { flexDirection: 'row', width: '100%', marginBottom: 16 },
    leftTimelineAxis: { alignItems: 'center', width: 24, marginRight: 16 },
    timelineDot: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
    timelineLineLink: { width: 2, position: 'absolute', top: 24, bottom: -20, backgroundColor: '#E2E8F0', zIndex: 1 },

    flowContentBlock: { flex: 1, justifyContent: 'center' },
    flowLabelTextText: { fontSize: 10, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.5 },
    flowAccountTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B', marginTop: 1 },
    flowSubText: { fontSize: 12, color: '#64748B', marginTop: 1 },

    debitAmountText: { fontSize: 14, fontWeight: '700', color: '#FF3B30', alignSelf: 'center' },
    creditAmountText: { fontSize: 14, fontWeight: '700', color: '#00C853', alignSelf: 'center' },

    // Metadata Summary Box
    detailsCardWrapper: { width: width * 0.92, backgroundColor: '#FFF', borderRadius: 20, marginTop: 16, paddingHorizontal: 20, paddingVertical: 14, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.02, shadowRadius: 4 },
    flatRowInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
    flatLabel: { fontSize: 13, color: '#64748B', fontWeight: '500' },
    flatValue: { fontSize: 13, color: '#334155', fontWeight: '600' },
    statusPillBadge: { backgroundColor: '#E8F8EE', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
    statusPillText: { fontSize: 11, color: '#00C853', fontWeight: '700', letterSpacing: 0.5 },

    // Secure Badge
    secureBrandingWrapper: { flexDirection: 'row', alignItems: 'center', marginTop: 30, opacity: 0.6 },
    secureBrandingText: { fontSize: 12, color: '#475569', fontWeight: '500', marginLeft: 6 },

    // Action Button Fixed Bottom
    actionFixedBottomContainer: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: '#FFF', paddingHorizontal: 20, paddingTop: 14, paddingBottom: Platform.OS === 'ios' ? 30 : 20, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    doneActionButton: { backgroundColor: '#1C3383', paddingVertical: 15, borderRadius: 16, justifyContent: 'center', alignItems: 'center', elevation: 2 },
    doneActionText: { color: '#FFF', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 }
});
 
export default PaymentSuccessScreen;