import { colors, spacing, radius, fontSizes } from '../constants/theme';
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
            <StatusBar barStyle="dark-content" backgroundColor={colors.paper} />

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
                                <Ionicons name="person-outline" size={22} color={colors.primary} style={styles.inputIcon} />
                                <TextInput
                                    ref={consumerIdRef}
                                    style={styles.input}
                                    placeholder="Enter your Consumer ID"
                                    placeholderTextColor={colors.hint}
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
                                <Ionicons name="lock-closed-outline" size={22} color={colors.primary} style={styles.inputIcon} />
                                <TextInput
                                    ref={passwordRef}
                                    style={styles.input}
                                    placeholder="Enter password"
                                    placeholderTextColor={colors.hint}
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
                                        color={colors.primary}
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
                                        <ActivityIndicator color={colors.white} size="small" />
                                    ) : (
                                        <>
                                            <Text style={styles.loginButtonText}>Secure Login</Text>
                                            <Ionicons name="shield-checkmark" size={18} color={colors.white} style={{ marginLeft: spacing.sm }} />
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
        backgroundColor: colors.deep,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContainer: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xl,
        minHeight: height,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: spacing.xxl,
    },
    logo: {
       borderRadius: radius.lg,
       backgroundColor: colors.white,
        width: 80,
        height: 80,
        marginBottom: 10,
    },
    welcomeText: {
        fontSize: fontSizes.hero,
        fontWeight: '700',
        color: colors.white,
        letterSpacing: 0.5,
    },
    subText: {
        fontSize: fontSizes.small,
        fontWeight: '600',
        color: colors.lavender,
        marginTop: spacing.sm,
    },
    card: {
       borderTopWidth: 4,
       borderTopColor: colors.accent,
        backgroundColor: colors.white,
        borderRadius: radius.xl,
        padding: spacing.xxl,
        borderWidth: 1,
        borderColor: colors.line,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 4,
    },
    cardHeader: {
        fontSize: fontSizes.title,
        fontWeight: '800',
        color: colors.deep,
        marginBottom: spacing.sm,
    },
    inputLabel: {
        fontSize: fontSizes.body,
        fontWeight: '700',
        color: colors.ink,
        marginBottom: 6,
        marginTop: 14,
    },
    inputWrapper: {
       minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.paper,
        borderWidth: 1,
        borderColor: colors.stroke,
        borderRadius: radius.md,
        paddingHorizontal: spacing.lg,
        height: 54,
    },
    inputIcon: {
        marginRight: spacing.md,
    },
    input: {
        flex: 1,
        color: colors.ink,
        fontSize: fontSizes.input,
        fontWeight: '600',
        paddingVertical: Platform.OS === 'ios' ? 10 : 0,
    },
    eyeIcon: {
        padding: spacing.xs,
    },
    buttonWrapper: {
        marginTop: 30,
        marginBottom: 5,
    },
    loginButton: {
       minHeight: 52,
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 56,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    disabledButton: {
        backgroundColor: colors.disabled,
    },
    loginButtonText: {
        color: colors.white,
        fontSize: fontSizes.input,
        fontWeight: '800',
    },
    bottomSpacer: {
        height: Platform.OS === 'ios' ? 30 : 20,
    },
});