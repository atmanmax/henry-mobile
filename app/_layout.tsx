/**
 * Root Layout
 * App navigation configuration using Expo Router
 */

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Colors } from "../src/constants";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.white },
          animation: "slide_from_right",
        }}
      >
        {/* Home/Search Screen */}
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
          }}
        />

        {/* Product Details Screen */}
        <Stack.Screen
          name="products/[id]"
          options={{
            headerShown: false,
            animation: "slide_from_right",
          }}
        />

        {/* Cart Screen */}
        <Stack.Screen
          name="cart"
          options={{
            headerShown: false,
            animation: "slide_from_right",
          }}
        />

        {/* Checkout WebView - Full Screen Modal */}
        <Stack.Screen
          name="checkout"
          options={{
            headerShown: false,
            presentation: "fullScreenModal",
            gestureEnabled: false,
          }}
        />

        {/* Card Collection WebView - Modal */}
        <Stack.Screen
          name="card-collection"
          options={{
            headerShown: false,
            presentation: "modal",
            gestureEnabled: false,
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
