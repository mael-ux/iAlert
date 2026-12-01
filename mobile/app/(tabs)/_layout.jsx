import { Tabs, Redirect } from "expo-router";
import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../ThemeContext"; // Import Theme Context
import { useLanguage } from "../LanguageContext"; // Import Language Context
import { View, ActivityIndicator } from "react-native";
import { isE2EBypassActive } from "../../lib/e2eAuth";

export default function TabsLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const { theme } = useTheme(); // Use Theme Hook
  const { t } = useLanguage(); // Use Language Hook
  const isE2EBypass = isE2EBypassActive();

  if (!isLoaded && !isE2EBypass) {
    return (
      <View 
        style={{ 
          flex: 1, 
          justifyContent: "center", 
          alignItems: "center", 
          backgroundColor: theme.background 
        }}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  // If not signed in, go to auth (unless E2E test bypass is explicitly active)
  if (!isSignedIn && !isE2EBypass) return <Redirect href="/(auth)/sign-in" />;

  return (
    <Tabs
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary, // Dynamic primary color
        tabBarInactiveTintColor: theme.textLight, // Dynamic inactive color
        tabBarStyle: {
          backgroundColor: theme.card, // Dynamic background (Card color usually looks best for nav bars)
          borderTopColor: theme.border, // Dynamic border
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 80,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="weather"
        options={{
          title: t('tabs.weather'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cloud-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="globe-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="feed"
        options={{
          title: t('tabs.feed'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="newspaper-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{ href: null }}  
      />
      <Tabs.Screen
        name="user"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}