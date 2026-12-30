import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import CardView from '../../components/CardView';
import useDebitCards from '../../hooks/useDebitCards';
import { colors, fontSizes, spacing } from '../../constants/theme';

export default function DebitCards() {
  const { cards, state, openCard, retry } = useDebitCards();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Debit Cards', headerTintColor: colors.deep }} />
      <ScrollView style={s.screen} contentContainerStyle={s.content}>
        {state === 'loading' && <ActivityIndicator accessibilityLabel="Loading cards" color={colors.primary} />}
        {state === 'error' && (
          <View style={s.center}>
            <Text style={s.label}>Unable to load debit cards.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={retry} style={s.retry}>
              <Text style={s.buttonText}>Try again</Text>
            </TouchableOpacity>
          </View>
        )}
        {state === 'ready' && !cards.length && <Text style={s.label}>No linked savings accounts found.</Text>}
        {cards.map(card => (
          <TouchableOpacity key={card.id} accessibilityRole="button" onPress={() => openCard(card)}
            accessibilityLabel={`Debit card ending ${card.last4}, savings account ending ${card.accountLast4}`}>
            <CardView card={card} />
            <View style={s.row}>
              <Text style={s.label}>Savings account •••• {card.accountLast4}</Text>
              <Ionicons name="chevron-forward" size={19} color={colors.primary} />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  screen: { backgroundColor: colors.paper },
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', padding: spacing.lg, gap: spacing.xl, paddingBottom: 48 },
  center: { alignItems: 'center', gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  label: { color: colors.deep, fontWeight: '600', fontSize: fontSizes.body },
  retry: { paddingVertical: spacing.md, paddingHorizontal: spacing.xl, backgroundColor: colors.primary, borderRadius: 12 },
  buttonText: { color: colors.white, fontWeight: '700' },
});
