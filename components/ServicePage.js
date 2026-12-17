import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, fontSizes } from '../constants/theme';

export function ServicePage({ title, children }) {
  const router = useRouter();
  return (
    <SafeAreaView style={ui.screen}>
      <View style={ui.header}>
        <TouchableOpacity accessibilityLabel="Back" accessibilityRole="button" hitSlop={12}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={ui.title}>{title}</Text>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Field({ label, ...props }) {
  return (
    <View style={ui.stack}>
      <Text style={ui.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={ui.field} autoCorrect={false}
        placeholderTextColor={colors.hint} {...props} />
    </View>
  );
}

export function Choice({ label, items, value, onChange }) {
  return (
    <View style={ui.stack}>
      <Text style={ui.label}>{label}</Text>
      <View style={ui.wrap}>
        {items.map(item => (
          <TouchableOpacity key={item} accessibilityRole="radio" accessibilityState={{ checked: value === item }}
            style={[ui.chip, value === item && ui.selected]} onPress={() => onChange(item)}>
            <Text style={ui.label}>{item}</Text>
          </TouchableOpacity>
        ))}
        {!items.length && <Text style={ui.note}>No options available.</Text>}
      </View>
    </View>
  );
}

export function Action({ label, onPress, secondary, disabled }) {
  return (
    <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={[ui.button, secondary && ui.secondary, disabled && ui.disabled]}>
      <Text style={[ui.buttonText, secondary && ui.label]}>{label}</Text>
    </TouchableOpacity>
  );
}

export async function preview(request) {
  try {
    const result = await request;
    Alert.alert(result.message);
  } catch {
    Alert.alert('Service unavailable');
  }
}

// Change the key when request inputs change to discard old results.
export function Resource({ load, children }) {
  const [result, setResult] = useState(undefined);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setResult(undefined);
    load().then(data => { if (active) setResult(data ?? null); })
      .catch(() => { if (active) setResult(null); });
    return () => { active = false; };
  }, [load, attempt]);
  if (result === undefined) return <ActivityIndicator accessibilityLabel="Loading" color={colors.primary} />;
  if (result === null || result.length === 0) return (
    <View style={ui.stack}>
      <Text style={ui.note}>No data available.</Text>
      <Action label="Retry" secondary onPress={() => setAttempt(attempt + 1)} />
    </View>
  );
  return children(result);
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: { backgroundColor: colors.deep, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.xl, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  title: { flex: 1, color: colors.white, fontSize: fontSizes.heading, fontWeight: '700' },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  card: { padding: spacing.lg, gap: spacing.lg, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg },
  stack: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grow: { flex: 1 },
  label: { color: colors.deep, fontWeight: '600', fontSize: fontSizes.body },
  note: { color: colors.muted, fontSize: fontSizes.small, lineHeight: 19 },
  sample: { color: colors.orange, fontSize: fontSizes.small, fontWeight: '600' },
  price: { fontSize: fontSizes.display, color: colors.primary, fontWeight: '700' },
  field: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.stroke, borderRadius: radius.md, padding: spacing.md, fontSize: fontSizes.input, color: colors.ink, minHeight: 50 },
  chip: { borderWidth: 1, borderColor: colors.line, padding: spacing.md, borderRadius: radius.md },
  selected: { backgroundColor: colors.lilac, borderColor: colors.primary },
  button: { backgroundColor: colors.primary, padding: spacing.lg, borderRadius: radius.md, alignItems: 'center', flexGrow: 1 },
  secondary: { backgroundColor: colors.peach },
  disabled: { opacity: 0.5 },
  buttonText: { fontSize: fontSizes.input, fontWeight: '700', color: colors.white },
});
