import { colors } from '../constants/theme';
import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [isLoading, setIsLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState(null); // Track initial route

  // 🚀 INSTANT Auth Check - No delay, immediate check
  useEffect(() => {
    const checkInitialAuth = async () => {
      try {
        const token = await SecureStore.getItemAsync('user_token');

        if (token) {
          // Token hai toh directly tabs pe bhejo
          setInitialRoute('(tabs)');
        } else {
          // Token nahi hai toh login pe bhejo
          setInitialRoute('login');
        }
      } catch (error) {
        console.error("Initial auth error:", error);
        setInitialRoute('login'); // Error case mein login safe option
      } finally {
        setIsLoading(false);
      }
    };

    checkInitialAuth();
  }, []); // Sirf ek baar chalega - MOUNT par

  // 🛡️ Real-Time Auth Guard for navigation changes
  useEffect(() => {
    if (isLoading || !initialRoute) return;

    const handleRouteChange = async () => {
      try {
        const token = await SecureStore.getItemAsync('user_token');
        const inAuthGroup = segments[0] === 'login';

        if (!token && !inAuthGroup) {
          // Token nahi aur login ke bahar hai
          router.replace('/login');
        } else if (token && inAuthGroup) {
          // Token hai aur login screen par hai
          router.replace('/(tabs)');
        }
      } catch (error) {
        console.error("Auth routing error:", error);
      }
    };

    handleRouteChange();
  }, [segments, isLoading, initialRoute]);

  // Loading state - NO flicker, smooth transition
  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.paper
      }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ⚡ Direct rendering without any flash
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade', // fade animation for smoother transition
      }}
      initialRouteName={initialRoute} 
    >
      {/* Login Screen */}
      <Stack.Screen name="login" />

      {/* Main Tabs Dashboard */}
      <Stack.Screen name="(tabs)" />

      {/* QR Display Page */}
      <Stack.Screen
        name="qr"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom'
        }}
      />

      {/* Scan QR Code Page */}
      <Stack.Screen
        name="scan-qr"
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade'
        }}
      />

      {/* Pay with UPI ID Page */}
      <Stack.Screen
        name="pay-with-upi"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom'
        }}
      />

      {/* UPI PIN Screen */}
      <Stack.Screen
        name="upi-screen"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom'
        }}
      />

      {/* Bank Transfer Page */}
      <Stack.Screen
        name="bank-transfer"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom'
        }}
      />

      {/* Mobile Recharge Page */}
      <Stack.Screen
        name="mobile-recharge"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom'
        }}
      />

      <Stack.Screen
        name="bank-add"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom'
        }}
      />

      {/* Payment Success Screen */}
      <Stack.Screen
        name="payment-success"
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade',
          gestureEnabled: false
        }}
      />
    </Stack>
  );
}