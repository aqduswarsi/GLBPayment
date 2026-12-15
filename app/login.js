import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    StyleSheet,
    SafeAreaView,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    Alert,
    ActivityIndicator,
    Keyboard,
    TouchableWithoutFeedback,
    Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const { height } = Dimensions.get('window');

const Login = () => {
    const router = useRouter();
    const [consumerId, setConsumerId] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    const scrollViewRef = useRef(null);
    const consumerIdRef = useRef(null);
    const passwordRef = useRef(null);

    // 🔥 KEYBOARD VISIBILITY HANDLING
    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            (e) => {
                setKeyboardVisible(true);
                // Scroll to active input when keyboard shows
                setTimeout(() => {
                    scrollViewRef.current?.scrollTo({ y: 100, animated: true });
                }, 100);
            }
        );
        const keyboardDidHideListener = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
            () => {
                setKeyboardVisible(false);
                // Scroll back to top when keyboard hides
                scrollViewRef.current?.scrollTo({ y: 0, animated: true });
            }
        );

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
        };
    }, []);

    // 🔥 DISMISS KEYBOARD ON TAP OUTSIDE
    const dismissKeyboard = () => {
        Keyboard.dismiss();
    };

    const handleLogin = async () => {
        dismissKeyboard();

        if (!consumerId || !password) {
            Alert.alert('Attention', 'Please enter both Consumer ID and Password.');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch('https://glbpay-master.onrender.com/api/home/consumer-login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    consumerid: Number(consumerId),
                    password: password,
                }),
            });

            const data = await response.json();

            if (response.ok && data.token) {
                await SecureStore.setItemAsync('user_token', data.token);
                Alert.alert('Success', data.msg || 'Logged in successfully!');
                router.replace('/(tabs)');
            } else {
                Alert.alert('Login Failed', data.msg || 'Invalid Credentials. Please try again.');
            }
        } catch (error) {
            console.error('Login Error:', error);
            Alert.alert('🌐 Network Error', 'Something went wrong. Please check your internet connection.');
        } finally {
            setLoading(false);
        }
    };

    const handleConsumerIdSubmit = () => {
        passwordRef.current?.focus();
    };

    const handlePasswordSubmit = () => {
        handleLogin();
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#E9EEFB" />

            <TouchableWithoutFeedback onPress={dismissKeyboard}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
                >
                    <ScrollView
                        ref={scrollViewRef}
                        contentContainerStyle={styles.scrollContainer}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        bounces={false}
                        scrollEnabled={true}
                        alwaysBounceVertical={false}
                    >
                        {/* Logo & Header Section */}
                        <View style={styles.logoContainer}>
                            <Image
                                source={require('../assets/icon.png')}
                                style={styles.logo}
                                resizeMode="contain"
                            />
                            <Text style={styles.welcomeText}>GLB Pay</Text>
                            <Text style={styles.subText}>Secure Digital Payments Portal</Text>
                        </View>

                        {/* Form Card Section */}
                        <View style={styles.card}>
                            <Text style={styles.cardHeader}>Login to Account</Text>

                            {/* Consumer ID Input */}
                            <Text style={styles.inputLabel}>Consumer ID</Text>
                            <View style={styles.inputWrapper}>
                                <Ionicons name="person-outline" size={22} color="#1C3383" style={styles.inputIcon} />
                                <TextInput
                                    ref={consumerIdRef}
                                    style={styles.input}
                                    placeholder="Enter your Consumer ID"
                                    placeholderTextColor="#A0AEC0"
                                    keyboardType="numeric"
                                    autoCapitalize="none"
                                    value={consumerId}
                                    onChangeText={setConsumerId}
                                    editable={!loading}
                                    returnKeyType="next"
                                    onSubmitEditing={handleConsumerIdSubmit}
                                    blurOnSubmit={false}
                                />
                            </View>

                            {/* Password Input */}
                            <Text style={styles.inputLabel}>Password</Text>
                            <View style={styles.inputWrapper}>
                                <Ionicons name="lock-closed-outline" size={22} color="#1C3383" style={styles.inputIcon} />
                                <TextInput
                                    ref={passwordRef}
                                    style={styles.input}
                                    placeholder="Enter password"
                                    placeholderTextColor="#A0AEC0"
                                    secureTextEntry={!showPassword}
                                    value={password}
                                    onChangeText={setPassword}
                                    editable={!loading}
                                    returnKeyType="done"
                                    onSubmitEditing={handlePasswordSubmit}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPassword(!showPassword)}
                                    style={styles.eyeIcon}
                                    disabled={loading}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons
                                        name={showPassword ? "eye-off-outline" : "eye-outline"}
                                        size={22}
                                        color="#1C3383"
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* 🔥 FIX: Login Button with minimum height to prevent hiding */}
                            <View style={styles.buttonWrapper}>
                                <TouchableOpacity
                                    style={[styles.loginButton, loading && styles.disabledButton]}
                                    onPress={handleLogin}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#fff" size="small" />
                                    ) : (
                                        <>
                                            <Text style={styles.loginButtonText}>Secure Login</Text>
                                            <Ionicons name="shield-checkmark" size={18} color="#fff" style={{ marginLeft: 8 }} />
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* 🔥 FIX: Extra bottom space to prevent button cutoff */}
                        <View style={styles.bottomSpacer} />
                    </ScrollView>
                </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    );
};

export default Login;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#E9EEFB',
    },
    keyboardView: {
        flex: 1,
    },
    scrollContainer: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 20,
        minHeight: height,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    logo: {
        width: 80,
        height: 80,
        marginBottom: 10,
    },
    welcomeText: {
        fontSize: 26,
        fontWeight: '900',
        color: '#000',
        letterSpacing: 0.5,
    },
    subText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#666',
        marginTop: 2,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 22,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 4,
    },
    cardHeader: {
        fontSize: 18,
        fontWeight: '800',
        color: '#000',
        marginBottom: 8,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#000',
        marginBottom: 6,
        marginTop: 14,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 54,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        color: '#000',
        fontSize: 16,
        fontWeight: '600',
        paddingVertical: Platform.OS === 'ios' ? 10 : 0,
    },
    eyeIcon: {
        padding: 4,
    },
    buttonWrapper: {
        marginTop: 30,
        marginBottom: 5,
    },
    loginButton: {
        backgroundColor: '#1C3383',
        borderRadius: 16,
        height: 56,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#1C3383',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    disabledButton: {
        backgroundColor: '#5c6b9c',
    },
    loginButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800',
    },
    bottomSpacer: {
        height: Platform.OS === 'ios' ? 30 : 20,
    },
});