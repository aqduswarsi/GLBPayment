import { getReceipt, clearReceipt } from '../services/payment';
import { colors, spacing, radius, fontSizes } from '../constants/theme';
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
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const PaymentSuccessScreen = () => {
    const router = useRouter();

    // 🌟 BLINKING & PULSE ANIMATION VALUE
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    const { transactionId } = useLocalSearchParams();
    const receipt = React.useMemo(() => getReceipt(transactionId), [transactionId]);

    // 🌟 ANIMATION TRIGGER: Screen par aate hi continuous loop chalega
    useEffect(() => {
        const pulse = Animated.loop(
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
        );
        pulse.start();
        return () => pulse.stop();
    }, [scaleAnim]);

    useEffect(() => {
        return () => clearReceipt(transactionId);
    }, [transactionId]);

    if (!receipt) return <Redirect href="/money" />;
    const { amount, merchantName, receiverUpiId, senderUpiId, timestamp } = receipt;

    const getPaymentDateTime = () => {
        const date = new Date(timestamp);
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: true };
        return `${date.toLocaleDateString('en-IN', options)}, ${date.toLocaleTimeString('en-IN', timeOptions)}`;
    };

    const debitOnly = receipt.localDebit;
    const upiReceipt = receipt.manual || debitOnly || Boolean(receipt.externalReference);
    const formatRupees = value => value.toLocaleString('en-IN', {
        minimumFractionDigits: 2, maximumFractionDigits: 2,
    });

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

                {/* --- 🌟 HEADER: ANIMATED SUCCESS TICK & AMOUNT --- */}
                <View style={styles.successHeaderCard}>

                    {/* Yahan par pulse animation lagayi hai green ring par */}
                    <Animated.View style={[styles.iconOutlineRing, { transform: [{ scale: scaleAnim }] }]}>
                        <View style={[styles.iconInnerCircle, debitOnly && styles.debitIcon]}>
                            <Ionicons name={debitOnly ? 'wallet-outline' : 'checkmark-done'} size={48} color={colors.white} />
                        </View>
                    </Animated.View>

                    <Text style={styles.successHeadingText}>
                        {receipt.manual ? 'Payment confirmed by GLB' : debitOnly ? 'Account debited' : upiReceipt ? 'Payment Successful' : 'Payment Success'}
                    </Text>
                    {debitOnly && <Text style={styles.debitNote}>No transfer to recipient</Text>}
                    <Text style={styles.dateTimeText}>{getPaymentDateTime()}</Text>

                    <View style={styles.amountContainer}>
                        <Text style={styles.currencyLabel}>₹</Text>
                        <Text style={styles.amountValueText}>
                            {parseFloat(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Text>
                    </View>
                </View>

                {upiReceipt ? (
                    <View style={[styles.flowCardWrapper, { width: "92%" }]}>
                        <Text style={styles.flatLabel}>{debitOnly ? 'Scanned UPI ID' : 'Paid to'}</Text>
                        {receipt.qrName ? <Text numberOfLines={2} style={styles.party}>{receipt.qrName}</Text> : null}
                        <Text selectable style={receipt.qrName ? styles.flowSubText : styles.party}>{receiverUpiId}</Text>
                        <View style={styles.receiptRule} />
                        <Text style={styles.flatLabel}>Debited from</Text>
                        <Text selectable style={styles.party}>{senderUpiId}</Text>
                        {Number.isFinite(receipt.remainingBalance) && (
                            <>
                                <View style={styles.receiptRule} />
                                <View style={styles.balanceRow}>
                                    <Text style={styles.flatLabel}>Remaining balance</Text>
                                    <Text style={styles.flatValue}>₹{formatRupees(receipt.remainingBalance)}</Text>
                                </View>
                            </>
                        )}
                    </View>
                ) : (
                    <>
                {/* --- 💸 VISUAL FLOW: DEBIT TO CREDIT TIMELINE --- */}
                <View style={styles.flowCardWrapper}>
                    <Text style={styles.sectionTitle}>Money Movement</Text>
                    <View style={styles.dividerLine} />

                    {/* 1. DEBITED NODE */}
                    <View style={styles.flowRow}>
                        <View style={styles.leftTimelineAxis}>
                            <View style={[styles.timelineDot, { backgroundColor: colors.danger }]}>
                                <Ionicons name="arrow-up-outline" size={14} color={colors.white} />
                            </View>
                            <View style={styles.timelineLineLink} />
                        </View>
                        <View style={styles.flowContentBlock}>
                            <Text style={styles.flowLabelTextText}>DEBITED FROM</Text>
                            <Text style={styles.flowAccountTitle}>GLB Pay Savings Account</Text>
                            <Text style={styles.flowSubText}>{senderUpiId || 'GLB Pay Internal Source'}</Text>
                        </View>
                        <Text style={styles.debitAmountText}>-₹{parseFloat(amount).toFixed(2)}</Text>
                    </View>

                    {/* 2. SECURE INTERMEDIARY NODE */}
                    <View style={styles.flowRow}>
                        <View style={styles.leftTimelineAxis}>
                            <View style={[styles.timelineDot, { backgroundColor: colors.primary }]}>
                                <Ionicons name="shield-checkmark" size={12} color={colors.white} />
                            </View>
                            <View style={styles.timelineLineLink} />
                        </View>
                        <View style={styles.flowContentBlock}>
                            <Text style={styles.flowLabelTextText}>PROCESSED SECURELY</Text>
                            <Text style={styles.flowAccountTitle}>GLB Pay Secure Gateway</Text>
                            <Text style={styles.flowSubText}>{receipt.externalReference ? 'UPI reference ' + receipt.externalReference : 'Debit and credit recorded'}</Text>
                        </View>
                    </View>

                    {/* 3. CREDITED NODE */}
                    <View style={[styles.flowRow, { marginBottom: 5 }]}>
                        <View style={styles.leftTimelineAxis}>
                            <View style={[styles.timelineDot, { backgroundColor: colors.success }]}>
                                <Ionicons name="arrow-down-outline" size={14} color={colors.white} />
                            </View>
                        </View>
                        <View style={styles.flowContentBlock}>
                            <Text style={styles.flowLabelTextText}>CREDITED TO</Text>
                            <Text style={styles.flowAccountTitle}>{merchantName}</Text>
                            <Text style={styles.flowSubText}>{receiverUpiId}</Text>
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
                    <Ionicons name="shield-checkmark" size={16} color={colors.muted} />
                    <Text style={styles.secureBrandingText}>GLB Pay transfer</Text>
                </View>

                    </>
                )}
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
    container: { flex: 1, backgroundColor: colors.paper },
    scrollContainer: { paddingBottom: 130, alignItems: 'center' },

    debitIcon: { backgroundColor: colors.primary, borderColor: colors.lavender, shadowOpacity: 0 },
    debitNote: { color: colors.white, fontSize: fontSizes.medium, marginTop: spacing.sm },
    party: { color: colors.ink, fontWeight: '700', fontSize: fontSizes.input, marginTop: spacing.xs },
    receiptRule: { height: 1, backgroundColor: colors.line, marginVertical: spacing.lg },
    balanceRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },

    // Header Style
    successHeaderCard: { width: '100%', backgroundColor: colors.deep, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, paddingTop: Platform.OS === 'ios' ? 20 : 50, paddingBottom: 35, alignItems: 'center', elevation: 3, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 10 },
    iconOutlineRing: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.glass, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
    iconInnerCircle: { borderWidth: 2, borderColor: colors.mint, width: 72, height: 72, borderRadius: 36, backgroundColor: colors.success, justifyContent: 'center', alignItems: 'center', elevation: 4, shadowColor: colors.success, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 5 },
    successHeadingText: { fontSize: fontSizes.title, fontWeight: '700', color: colors.white, letterSpacing: 0.2 },
    dateTimeText: { fontSize: fontSizes.small, color: colors.lavender, marginTop: 5, fontWeight: '500' },
    amountContainer: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.xl, backgroundColor: colors.primary, paddingHorizontal: 26, paddingVertical: spacing.md, borderRadius: radius.lg},
    currencyLabel: { fontSize: 24, fontWeight: '700', color: colors.accent, marginRight: 3 },
    amountValueText: { fontSize: fontSizes.hero, fontWeight: '800', color: colors.white, letterSpacing: 0.3 },

    // Money Movement Flow Card Styles
    flowCardWrapper: { borderWidth: 1, borderColor: colors.line, width: width * 0.92, backgroundColor: colors.white, borderRadius: radius.lg, marginTop: spacing.xl, padding: spacing.xl, elevation: 2, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10},
    sectionTitle: { fontSize: fontSizes.small, fontWeight: '700', color: colors.primary, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.md },
    dividerLine: { height: 1, backgroundColor: colors.paper, marginBottom: 18 },

    flowRow: { flexDirection: 'row', width: '100%', marginBottom: spacing.lg },
    leftTimelineAxis: { alignItems: 'center', width: 24, marginRight: spacing.lg },
    timelineDot: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
    timelineLineLink: { width: 2, position: 'absolute', top: 24, bottom: -20, backgroundColor: colors.lavender, zIndex: 1 },

    flowContentBlock: { flex: 1, justifyContent: 'center' },
    flowLabelTextText: { fontSize: fontSizes.micro, fontWeight: '700', color: colors.hint, letterSpacing: 0.5 },
    flowAccountTitle: { fontSize: fontSizes.medium, fontWeight: '700', color: colors.ink, marginTop: 1 },
    flowSubText: { fontSize: fontSizes.caption, color: colors.muted, marginTop: 1 },

    debitAmountText: { fontSize: fontSizes.body, fontWeight: '700', color: colors.danger, alignSelf: 'center' },
    creditAmountText: { fontSize: fontSizes.body, fontWeight: '700', color: colors.success, alignSelf: 'center' },

    // Metadata Summary Box
    detailsCardWrapper: { borderWidth: 1, borderColor: colors.line, width: width * 0.92, backgroundColor: colors.white, borderRadius: radius.lg, marginTop: spacing.lg, paddingHorizontal: spacing.xl, paddingVertical: 14, elevation: 2, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 10},
    flatRowInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
    flatLabel: { fontSize: fontSizes.small, color: colors.muted, fontWeight: '500' },
    flatValue: { fontSize: fontSizes.small, color: colors.ink, fontWeight: '600' },
    statusPillBadge: { backgroundColor: colors.mint, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 8 },
    statusPillText: { fontSize: 11, color: colors.success, fontWeight: '700', letterSpacing: 0.5 },

    // Secure Badge
    secureBrandingWrapper: { flexDirection: 'row', alignItems: 'center', marginTop: 30, opacity: 0.6 },
    secureBrandingText: { fontSize: fontSizes.caption, color: colors.muted, fontWeight: '500', marginLeft: 6 },

    // Action Button Fixed Bottom
    actionFixedBottomContainer: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: colors.white, paddingHorizontal: spacing.xl, paddingTop: 14, paddingBottom: Platform.OS === 'ios' ? 30 : 20, borderTopWidth: 1, borderTopColor: colors.paper },
    doneActionButton: { minHeight: 52, backgroundColor: colors.primary, paddingVertical: 15, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', elevation: 2 },
    doneActionText: { color: colors.white, fontSize: fontSizes.input, fontWeight: '700', letterSpacing: 0.3 }
});
 
export default PaymentSuccessScreen;