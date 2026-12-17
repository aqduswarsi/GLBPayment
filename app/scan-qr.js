import { colors, spacing, radius, fontSizes } from '../constants/theme';
import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, SafeAreaView, Animated, Easing, Dimensions, Platform, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { PinchGestureHandler, GestureHandlerRootView, State } from 'react-native-gesture-handler';

const { width, height } = Dimensions.get('window');

const ScanNow = () => {
    const router = useRouter();
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const [flashOn, setFlashOn] = useState(false);
    const [zoom, setZoom] = useState(0);
    const [scanAnim] = useState(new Animated.Value(0));
    const [isProcessing, setIsProcessing] = useState(false);
    const cameraRef = useRef(null);
    const lastZoom = useRef(0);

    // Start scan line animation
    React.useEffect(() => {
        startScanAnimation();
    }, []);

    const startScanAnimation = () => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scanAnim, {
                    toValue: 1,
                    duration: 2500,
                    easing: Easing.linear,
                    useNativeDriver: true,
                }),
                Animated.timing(scanAnim, {
                    toValue: 0,
                    duration: 2500,
                    easing: Easing.linear,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    };

    // 🔥 PINCH ZOOM HANDLER
    const onPinchEvent = (event) => {
        const { scale } = event.nativeEvent;
        const newZoom = Math.min(Math.max((scale - 1) * 0.5, 0), 1);
        setZoom(newZoom);
        lastZoom.current = newZoom;
    };

    const onPinchStateChange = (event) => {
        if (event.nativeEvent.state === State.END) {
            console.log('Zoom ended at:', lastZoom.current);
        }
    };

    if (!permission) {
        return (
            <View style={styles.centerContainer}>
                <View style={styles.loadingContainer}>
                    <Ionicons name="scan-outline" size={50} color={colors.accent} />
                    <Text style={styles.loadingText}>Loading Camera...</Text>
                </View>
            </View>
        );
    }

    if (!permission.granted) {
        return (
            <View style={styles.centerContainer}>
                <View style={styles.permissionBox}>
                    <Ionicons name="camera" size={50} color={colors.primary} />
                    <Text style={styles.permissionTitle}>Camera Access Required</Text>
                    <Text style={styles.permissionText}>
                        We need camera permission to scan QR codes
                    </Text>
                    <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
                        <Text style={styles.permissionBtnText}>Grant Permission</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    // QR SCAN HANDLER - Camera se scan
    const handleBarCodeScanned = ({ data }) => {
        if (!scanned) {
            setScanned(true);
            const upiData = extractUpiData(data);
            router.replace({
                pathname: '/upi-screen',
                params: {
                    upiData: upiData,
                    flowType: 'upi'
                }
            });
        }
    };

    // EXTRACT UPI DATA
    const extractUpiData = (qrText) => {
        try {
            if (qrText.includes('upi://pay') || qrText.includes('pay?pa=')) {
                return qrText;
            }
            if (qrText.includes('"pa"')) {
                const jsonMatch = qrText.match(/"pa"\s*:\s*"([^"]+)"/);
                if (jsonMatch) {
                    return `upi://pay?pa=${jsonMatch[1]}&cu=INR`;
                }
            }
            if (qrText.includes('@') && !qrText.includes('http')) {
                return `upi://pay?pa=${qrText.trim()}&cu=INR`;
            }
            return qrText;
        } catch (error) {
            return qrText;
        }
    };

    // 🔥 GALLERY UPLOAD - Manual QR detection using camera scan
    const openGallery = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Please allow gallery access');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: false,
                quality: 1,
                base64: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setIsProcessing(true);
                
                // 🔥 NOTE: Since we don't have a QR reader library,
                // we'll show a prompt to enter UPI ID manually
                Alert.alert(
                    'Enter UPI ID',
                    'Please enter the UPI ID from the QR code image:',
                    [
                        {
                            text: 'Cancel',
                            style: 'cancel',
                            onPress: () => setIsProcessing(false)
                        },
                        {
                            text: 'Submit',
                            onPress: (text) => {
                                if (text && text.includes('@')) {
                                    const upiData = `upi://pay?pa=${text.trim()}&cu=INR`;
                                    router.replace({
                                        pathname: '/upi-screen',
                                        params: {
                                            upiData: upiData,
                                            flowType: 'upi'
                                        }
                                    });
                                } else {
                                    Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID (e.g., name@bank)');
                                }
                                setIsProcessing(false);
                            }
                        }
                    ],
                    { cancelable: true }
                );
                setIsProcessing(false);
            }
        } catch (error) {
            setIsProcessing(false);
            console.error('Gallery error:', error);
            Alert.alert('Error', 'Failed to process QR code from image. Please try again.');
        }
    };

    const toggleFlash = () => {
        setFlashOn(!flashOn);
    };

    const scanLineTranslate = scanAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [-100, 100],
    });

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaView style={styles.container}>
                {/* Camera with Pinch to Zoom */}
                <PinchGestureHandler
                    onGestureEvent={onPinchEvent}
                    onHandlerStateChange={onPinchStateChange}
                >
                    <View style={styles.screen}>
                        <CameraView
                            ref={cameraRef}
                            style={styles.cameraPreview}
                            facing="back"
                            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                            enableTorch={flashOn}
                            zoom={zoom}
                        />

                    {/* Overlay */}
                    <View style={styles.overlay}>
                        {/* Scan Frame */}
                        <View style={styles.scanContainer}>
                            <View style={styles.scanFrame}>
                                <View style={[styles.corner, styles.cornerTL]} />
                                <View style={[styles.corner, styles.cornerTR]} />
                                <View style={[styles.corner, styles.cornerBL]} />
                                <View style={[styles.corner, styles.cornerBR]} />
                                <Animated.View
                                    style={[
                                        styles.scanLine,
                                        { transform: [{ translateY: scanLineTranslate }] }
                                    ]}
                                >
                                    <View style={styles.scanLineGradient} />
                                </Animated.View>
                            </View>
                            <View style={styles.scanHint}>
                                <Text style={styles.instruction}>Place QR code inside frame</Text>
                                <Text style={styles.zoomInstruction}>Pinch to zoom</Text>
                            </View>
                        </View>

                        {/* Bottom Controls */}
                        <View style={styles.bottomControls}>
                            {/* Close Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={() => router.back()}>
                                <View style={styles.controlIconBg}>
                                    <Ionicons name="close" size={28} color={colors.white} />
                                </View>
                                <Text style={styles.controlLabel}>Close</Text>
                            </TouchableOpacity>

                            {/* Flash Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={toggleFlash}>
                                <View style={[styles.controlIconBg, flashOn && styles.flashActive]}>
                                    <Ionicons name={flashOn ? "flash" : "flash-outline"} size={28} color={colors.white} />
                                </View>
                                <Text style={styles.controlLabel}>{flashOn ? 'Flash ON' : 'Flash OFF'}</Text>
                            </TouchableOpacity>

                            {/* Gallery Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={openGallery} disabled={isProcessing}>
                                <View style={[styles.controlIconBg, isProcessing && styles.processingBtn]}>
                                    {isProcessing ? (
                                        <ActivityIndicator size="small" color={colors.white} />
                                    ) : (
                                        <Ionicons name="images-outline" size={28} color={colors.white} />
                                    )}
                                </View>
                                <Text style={styles.controlLabel}>
                                    {isProcessing ? 'Processing...' : 'Gallery'}
                                </Text>
                            </TouchableOpacity>

                            {/* My QR Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={() => router.push('/qr')}>
                                <View style={styles.controlIconBg}>
                                    <Ionicons name="qr-code-outline" size={28} color={colors.white} />
                                </View>
                                <Text style={styles.controlLabel}>My QR</Text>
                            </TouchableOpacity>

                            {/* Rescan Button */}
                            {scanned && (
                                <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)}>
                                    <Ionicons name="refresh-outline" size={24} color={colors.white} />
                                    <Text style={styles.rescanText}>Scan Again</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                </View>
                </PinchGestureHandler>
            </SafeAreaView>
        </GestureHandlerRootView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.camera
    },

    screen: {
        flex: 1
    },

    cameraPreview: {
        flex: 1
    },

    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.deep,
        paddingHorizontal: spacing.xl
    },

    loadingContainer: {
        alignItems: 'center'
    },

    loadingText: {
        marginTop: 10,
        fontSize: fontSizes.input,
        color: colors.white,
        fontWeight: '500'
    },

    permissionBox: {
        borderTopWidth: 4,
        borderTopColor: colors.accent,
        backgroundColor: colors.white,
        padding: 30,
        borderRadius: radius.xl,
        alignItems: 'center',
        width: '100%',
        borderWidth: 1,
        borderColor: colors.line
    },

    permissionTitle: {
        fontSize: fontSizes.heading,
        fontWeight: '700',
        color: colors.deep,
        marginTop: 15,
        marginBottom: 10
    },

    permissionText: {
        fontSize: fontSizes.body,
        color: colors.muted,
        textAlign: 'center',
        marginBottom: spacing.xl,
        lineHeight: 20
    },

    permissionBtn: {
        minHeight: 52,
        backgroundColor: colors.primary,
        paddingHorizontal: 30,
        paddingVertical: 14,
        borderRadius: radius.md
    },

    permissionBtnText: {
        color: colors.white,
        fontSize: fontSizes.input,
        fontWeight: '600'
    },

    overlay: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },

    scanContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1
    },

    scanHint: {
        backgroundColor: colors.dark,
        marginTop: spacing.xl,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.lg,
    },
    scanFrame: {
        width: 250,
        height: 250,
        borderRadius: radius.xl,
        backgroundColor: colors.clear,
        borderWidth: 1,
        borderColor: colors.glass,
        position: 'relative',
        overflow: 'hidden'
    },

    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
        borderColor: colors.accent,
        borderWidth: 4
    },

    cornerTL: {
        top: 8,
        left: 8,
        borderRightWidth: 0,
        borderBottomWidth: 0,
        borderRadius: radius.md
    },

    cornerTR: {
        top: 8,
        right: 8,
        borderLeftWidth: 0,
        borderBottomWidth: 0,
        borderRadius: radius.md
    },

    cornerBL: {
        bottom: 8,
        left: 8,
        borderRightWidth: 0,
        borderTopWidth: 0,
        borderRadius: radius.md
    },

    cornerBR: {
        bottom: 8,
        right: 8,
        borderLeftWidth: 0,
        borderTopWidth: 0,
        borderRadius: radius.md
    },

    scanLine: {
        position: 'absolute',
        left: 20,
        right: 20,
        height: 3,
        top: 124
    },

    scanLineGradient: {
        borderRadius: radius.pill,
        flex: 1,
        backgroundColor: colors.accent,
        opacity: 0.8
    },

    instruction: {
        color: colors.white,
        fontSize: fontSizes.medium,
        marginTop: 0,
        fontWeight: '700',
        textAlign: 'center'
    },

    zoomInstruction: {
        color: colors.lavender,
        fontSize: fontSizes.caption,
        marginTop: spacing.xs,
        fontWeight: '400',
        textAlign: 'center'
    },

    bottomControls: {
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: spacing.sm,
        paddingBottom: Platform.OS === 'ios' ? 30 : 20,
        paddingTop: spacing.xxl,
        backgroundColor: colors.deep,
        flexWrap: 'wrap',
        gap: spacing.sm
    },

    controlBtn: {
        minWidth: 60,
        alignItems: 'center',
        marginHorizontal: 0
    },

    controlIconBg: {
        width: 52,
        height: 52,
        borderRadius: radius.lg,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.glass
    },

    flashActive: {
        backgroundColor: colors.orange,
        borderColor: colors.accent
    },

    processingBtn: {
        backgroundColor: colors.glass,
        borderColor: colors.glass
    },

    controlLabel: {
        color: colors.white,
        fontSize: fontSizes.caption,
        fontWeight: '500',
        marginTop: spacing.sm
    },

    rescanBtn: {
        justifyContent: 'center',
        width: '90%',
        flexDirection: 'row',
        backgroundColor: colors.violet,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        borderRadius: 25,
        alignItems: 'center',
        marginLeft: 0
    },

    rescanText: {
        color: colors.white,
        fontSize: fontSizes.body,
        fontWeight: '600',
        marginLeft: spacing.sm
    }
});

export default ScanNow;