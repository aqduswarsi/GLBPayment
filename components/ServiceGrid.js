import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AppIcon from './AppIcon';
import { useRouter } from 'expo-router';
import { colors, fontSizes, radius, spacing } from '../constants/theme';
import { getServices } from '../services/api';

export default function ServiceGrid() {
  const router = useRouter();
  return getServices().map(({ title, items }) => (
    <View key={title} style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.grid}>
        {items.map(({ id, route, icon, label }) => (
          <TouchableOpacity key={id} accessibilityRole="button" style={styles.item}
            onPress={() => router.push(route || `/service/${id}`)}>
            <AppIcon name={icon} size={31} tile={50} />
            <Text style={styles.label}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  ));
}

const styles = StyleSheet.create({
  group: { marginHorizontal: spacing.lg, marginTop: spacing.xxl },
  title: { color: colors.deep, fontSize: fontSizes.heading, fontWeight: '700', marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, paddingTop: spacing.lg },
  item: { width: '33.33%', alignItems: 'center', paddingHorizontal: spacing.xs, paddingBottom: spacing.lg },
  label: { textAlign: 'center', marginTop: spacing.sm, color: colors.ink, fontSize: fontSizes.small, fontWeight: '600' },
});
