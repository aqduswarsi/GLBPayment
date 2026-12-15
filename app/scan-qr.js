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
                    <Ionicons name="scan-outline" size={50} color="#1C3383" />
                    <Text style={styles.loadingText}>Loading Camera...</Text>
                </View>
            </View>
        );
    }

    if (!permission.granted) {
        return (
            <View style={styles.centerContainer}>
                <View style={styles.permissionBox}>
                    <Ionicons name="camera" size={50} color="#1C3383" />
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
                            <Text style={styles.instruction}>Place QR code inside frame</Text>
                            <Text style={styles.zoomInstruction}>Pinch to zoom</Text>
                        </View>

                        {/* Bottom Controls */}
                        <View style={styles.bottomControls}>
                            {/* Close Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={() => router.back()}>
                                <View style={styles.controlIconBg}>
                                    <Ionicons name="close" size={28} color="#fff" />
                                </View>
                                <Text style={styles.controlLabel}>Close</Text>
                            </TouchableOpacity>

                            {/* Flash Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={toggleFlash}>
                                <View style={[styles.controlIconBg, flashOn && styles.flashActive]}>
                                    <Ionicons name={flashOn ? "flash" : "flash-outline"} size={28} color="#fff" />
                                </View>
                                <Text style={styles.controlLabel}>{flashOn ? 'Flash ON' : 'Flash OFF'}</Text>
                            </TouchableOpacity>

                            {/* Gallery Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={openGallery} disabled={isProcessing}>
                                <View style={[styles.controlIconBg, isProcessing && styles.processingBtn]}>
                                    {isProcessing ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <Ionicons name="images-outline" size={28} color="#fff" />
                                    )}
                                </View>
                                <Text style={styles.controlLabel}>
                                    {isProcessing ? 'Processing...' : 'Gallery'}
                                </Text>
                            </TouchableOpacity>

                            {/* My QR Button */}
                            <TouchableOpacity style={styles.controlBtn} onPress={() => router.push('/qr')}>
                                <View style={styles.controlIconBg}>
                                    <Ionicons name="qr-code-outline" size={28} color="#fff" />
                                </View>
                                <Text style={styles.controlLabel}>My QR</Text>
                            </TouchableOpacity>

                            {/* Rescan Button */}
                            {scanned && (
                                <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)}>
                                    <Ionicons name="refresh-outline" size={24} color="#fff" />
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
        backgroundColor: '#000' 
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
        backgroundColor: '#E9EEFB',
        paddingHorizontal: 20 
    },
    
    loadingContainer: { 
        alignItems: 'center' 
    },
    
    loadingText: { 
        marginTop: 10, 
        fontSize: 16, 
        color: '#666',
        fontWeight: '500'
    },
    
    permissionBox: { 
        backgroundColor: '#fff', 
        padding: 30, 
        borderRadius: 20, 
        alignItems: 'center', 
        width: '100%',
        borderWidth: 1,
        borderColor: '#E0E0E0'
    },
    
    permissionTitle: { 
        fontSize: 20, 
        fontWeight: '700', 
        color: '#000', 
        marginTop: 15,
        marginBottom: 10 
    },
    
    permissionText: { 
        fontSize: 14, 
        color: '#666', 
        textAlign: 'center', 
        marginBottom: 20, 
        lineHeight: 20 
    },
    
    permissionBtn: { 
        backgroundColor: '#1C3383', 
        paddingHorizontal: 30, 
        paddingVertical: 14, 
        borderRadius: 12
    },
    
    permissionBtnText: { 
        color: '#fff', 
        fontSize: 16, 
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
    
    scanFrame: { 
        width: 250, 
        height: 250, 
        borderRadius: 16, 
        backgroundColor: 'rgba(255,255,255,0.02)', 
        borderWidth: 1, 
        borderColor: 'rgba(255,255,255,0.1)', 
        position: 'relative', 
        overflow: 'hidden' 
    },
    
    corner: { 
        position: 'absolute', 
        width: 25, 
        height: 25, 
        borderColor: '#fff', 
        borderWidth: 3 
    },
    
    cornerTL: { 
        top: 8, 
        left: 8, 
        borderRightWidth: 0, 
        borderBottomWidth: 0, 
        borderRadius: 3 
    },
    
    cornerTR: { 
        top: 8, 
        right: 8, 
        borderLeftWidth: 0, 
        borderBottomWidth: 0, 
        borderRadius: 3 
    },
    
    cornerBL: { 
        bottom: 8, 
        left: 8, 
        borderRightWidth: 0, 
        borderTopWidth: 0, 
        borderRadius: 3 
    },
    
    cornerBR: { 
        bottom: 8, 
        right: 8, 
        borderLeftWidth: 0, 
        borderTopWidth: 0, 
        borderRadius: 3 
    },
    
    scanLine: { 
        position: 'absolute', 
        left: 20, 
        right: 20, 
        height: 2, 
        top: 0 
    },
    
    scanLineGradient: { 
        flex: 1, 
        backgroundColor: '#1C3383', 
        opacity: 0.8 
    },
    
    instruction: { 
        color: 'rgba(255,255,255,0.7)', 
        fontSize: 14, 
        marginTop: 20, 
        fontWeight: '500',
        textAlign: 'center'
    },
    
    zoomInstruction: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
        marginTop: 8,
        fontWeight: '400',
        textAlign: 'center'
    },
    
    bottomControls: { 
        flexDirection: 'row', 
        justifyContent: 'space-around', 
        alignItems: 'center',
        width: '100%', 
        paddingHorizontal: 15,
        paddingBottom: Platform.OS === 'ios' ? 30 : 20,
        paddingTop: 15,
        backgroundColor: 'rgba(0,0,0,0.6)',
        flexWrap: 'wrap',
        gap: 10
    },
    
    controlBtn: { 
        alignItems: 'center',
        marginHorizontal: 5
    },
    
    controlIconBg: { 
        width: 56, 
        height: 56, 
        borderRadius: 28, 
        backgroundColor: 'rgba(255,255,255,0.1)', 
        justifyContent: 'center', 
        alignItems: 'center', 
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)'
    },
    
    flashActive: {
        backgroundColor: 'rgba(255, 215, 0, 0.3)',
        borderColor: '#FFD700'
    },
    
    processingBtn: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderColor: 'rgba(255,255,255,0.2)'
    },
    
    controlLabel: { 
        color: 'rgba(255,255,255,0.8)', 
        fontSize: 11, 
        fontWeight: '500',
        marginTop: 4
    },
    
    rescanBtn: { 
        flexDirection: 'row', 
        backgroundColor: '#1C3383', 
        paddingHorizontal: 20, 
        paddingVertical: 12, 
        borderRadius: 25, 
        alignItems: 'center',
        marginLeft: 10
    },
    
    rescanText: { 
        color: '#fff', 
        fontSize: 14, 
        fontWeight: '600', 
        marginLeft: 8 
    }
});

export default ScanNow;