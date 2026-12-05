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
          tabBarActiveTintColor: '#0C2577',
          tabBarInactiveTintColor: '#8E8E93',

          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            marginBottom: 5,
          },

          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 0,
            elevation: 0,
            height: 85,
            paddingTop: 10,
          },
        }}
      >
        {/* First Tab */}
        <Tabs.Screen
          name="index"
          options={{
            title: 'GLB',
            tabBarIcon: ({ color }) => <Ionicons name="home" size={26} color={color} />,
          }}
        />

        {/* Second Tab (Money with Rupee Symbol) */}
        <Tabs.Screen
          name="money" // Ya jo aapka file name hai
          options={{
            title: 'Money',
            tabBarIcon: ({ color }) => <FontAwesome name="rupee" size={26} color={color} />,
          }}
        />

        {/* Third Tab (You) */}
        <Tabs.Screen
          name="profile"
          options={{
            title: 'You',
            tabBarIcon: ({ color }) => <Ionicons name="person" size={26} color={color} />,
          }}
        />
      </Tabs>
    </>
  );
}