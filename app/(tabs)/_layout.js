import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router"; // ✅ This is the correct way

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        // tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
        headerShown: false,
        // tabBarButton: HapticTab,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Dashboard",
          headerTitle: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      {/* <Tabs.Screen name="about" options={{ title: "About" }} /> */}
    </Stack>
  );
}
