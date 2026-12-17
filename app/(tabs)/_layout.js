import { colors, spacing, radius, fontSizes } from '../../constants/theme';
import { Tabs } from 'expo-router';
import { Ionicons, FontAwesome } from '@expo/vector-icons'; // FontAwesome import kiya
import { StatusBar } from 'expo-status-bar';

export default function TabLayout() {
  return (
    <>
      <StatusBar hidden={true} />

      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.hint,

          tabBarActiveBackgroundColor: colors.lilac,
          tabBarItemStyle: {
            borderRadius: radius.lg,
            marginHorizontal: spacing.sm,
            marginBottom: spacing.xs,
          },
          tabBarLabelStyle: {
            fontSize: fontSizes.caption,
            fontWeight: '600',
            marginBottom: 5,
          },

          tabBarStyle: {
            backgroundColor: colors.white,
            borderTopWidth: 1,
            borderTopColor: colors.line,
            shadowColor: colors.shadow,
            shadowOpacity: 0.08,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: -4 },
            elevation: 8,
            height: 90,
            paddingTop: spacing.sm,
          },
        }}
      >
        {/* First Tab */}
        <Tabs.Screen
          name="index"
          options={{
            title: 'GLB',
            tabBarIcon: ({ color }) => <Ionicons name="home" size={23} color={color} />,
          }}
        />

        {/* Second Tab (Money with Rupee Symbol) */}
        <Tabs.Screen
          name="money" // Ya jo aapka file name hai
          options={{
            title: 'Money',
            tabBarIcon: ({ color }) => <FontAwesome name="rupee" size={23} color={color} />,
          }}
        />

        {/* Third Tab (You) */}
        <Tabs.Screen
          name="profile"
          options={{
            title: 'You',
            tabBarIcon: ({ color }) => <Ionicons name="person-outline" size={23} color={color} />,
          }}
        />
      </Tabs>
    </>
  );
}