import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, fontSizes, radius, spacing } from '../constants/theme';
import { getServices } from '../services/api';

export default function ServiceGrid() {
  const router = useRouter();
  return getServices().map(({ title, items }) => (
    <View key={title} style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.grid}>
        {items.map(({ id, route, icon, label }, index) => (
          <TouchableOpacity key={id} accessibilityRole="button" style={styles.item}
            onPress={() => router.push(route || `/service/${id}`)}>
            <View style={[styles.icon, index % 3 === 0 && styles.warm]}>
              <MaterialCommunityIcons name={icon} size={26} color={colors.primary} />
            </View>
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
  icon: { backgroundColor: colors.lilac, borderRadius: radius.md, padding: spacing.md },
  warm: { backgroundColor: colors.peach },
  label: { textAlign: 'center', marginTop: spacing.sm, color: colors.ink, fontSize: fontSizes.small, fontWeight: '600' },
});
