/**
 * Card Collection Screen
 * WebView for secure card/payment method collection - High-security screen
 *
 * This screen is used when the user needs to add or manage payment methods.
 * Rendered in a WebView to ensure PCI compliance and secure card handling.
 */

import React, { useCallback, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { WebView } from "react-native-webview";
import type {
  WebViewNavigation,
  WebViewMessageEvent,
} from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { Colors, BorderRadius, Spacing, FontSizes } from "../src/constants";

export default function CardCollectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ url: string; returnPath?: string }>();
  const webViewRef = useRef<WebView>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);

  const cardCollectionUrl = params.url;
  const returnPath = params.returnPath || "/";

  const handleClose = useCallback(() => {
    Alert.alert(
      "Cancel Card Entry?",
      "Are you sure you want to cancel? Your card details will not be saved.",
      [
        { text: "Continue", style: "cancel" },
        { text: "Cancel", style: "destructive", onPress: () => router.back() },
      ]
    );
  }, [router]);

  const handleNavigationStateChange = useCallback(
    (navState: WebViewNavigation) => {
      setCanGoBack(navState.canGoBack);

      // Handle successful card addition
      const url = navState.url.toLowerCase();
      if (
        url.includes("/success") ||
        url.includes("/card-added") ||
        url.includes("payment_method_added=true")
      ) {
        Alert.alert(
          "Card Added",
          "Your payment method has been added successfully.",
          [
            {
              text: "Continue",
              onPress: () => router.replace(returnPath),
            },
          ]
        );
      }
    },
    [router, returnPath]
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);

        if (data.type === "card_added") {
          router.replace(returnPath);
        } else if (data.type === "card_error") {
          setError(data.message || "Failed to add card");
        } else if (data.type === "close") {
          router.back();
        }
      } catch {
        // Not a JSON message, ignore
      }
    },
    [router, returnPath]
  );

  const handleLoadStart = useCallback(() => {
    setLoading(true);
    setError(null);
  }, []);

  const handleLoadEnd = useCallback(() => {
    setLoading(false);
  }, []);

  const handleError = useCallback(() => {
    setLoading(false);
    setError("Failed to load secure form. Please try again.");
  }, []);

  const handleRetry = useCallback(() => {
    setError(null);
    webViewRef.current?.reload();
  }, []);

  if (!cardCollectionUrl) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={Colors.gray[900]} />
          </Pressable>
          <Text style={styles.headerTitle}>Add Payment Method</Text>
          <View style={styles.headerButton} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="card" size={48} color={Colors.gray[400]} />
          <Text style={styles.errorTitle}>No URL Provided</Text>
          <Text style={styles.errorMessage}>
            Please try again from the checkout flow.
          </Text>
          <Pressable onPress={() => router.back()} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
          gestureEnabled: false, // Prevent accidental swipe during card entry
          presentation: "modal",
        }}
      />

      <View style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <Pressable onPress={handleClose} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={Colors.gray[900]} />
          </Pressable>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Add Payment Method</Text>
            <View style={styles.secureIndicator}>
              <Ionicons
                name="lock-closed"
                size={12}
                color={Colors.primaryDark}
              />
              <Text style={styles.secureText}>256-bit encryption</Text>
            </View>
          </View>
          <View style={styles.headerButton} />
        </View>

        {/* Loading Overlay */}
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading secure form...</Text>
          </View>
        )}

        {/* Error State */}
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={48} color={Colors.red[600]} />
            <Text style={styles.errorTitle}>Unable to Load Form</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <Pressable onPress={handleRetry} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          /* WebView */
          <WebView
            ref={webViewRef}
            source={{ uri: cardCollectionUrl }}
            style={styles.webView}
            onNavigationStateChange={handleNavigationStateChange}
            onMessage={handleMessage}
            onLoadStart={handleLoadStart}
            onLoadEnd={handleLoadEnd}
            onError={handleError}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={false}
            // Enhanced security for card collection
            incognito={true} // Don't persist sensitive data
            cacheEnabled={false}
            allowsBackForwardNavigationGestures={false}
            // Inject script to communicate with React Native
            injectedJavaScript={`
              (function() {
                // Listen for card collection events
                window.addEventListener('message', function(event) {
                  window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
                });
                
                // Override any close buttons to communicate with RN
                document.querySelectorAll('[data-action="close"]').forEach(function(el) {
                  el.addEventListener('click', function(e) {
                    e.preventDefault();
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'close' }));
                  });
                });
                
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'page_loaded' }));
              })();
              true;
            `}
          />
        )}

        {/* Security Footer */}
        <View
          style={[
            styles.securityFooter,
            { paddingBottom: insets.bottom + Spacing.sm },
          ]}
        >
          <View style={styles.securityRow}>
            <Ionicons
              name="shield-checkmark"
              size={16}
              color={Colors.primaryDark}
            />
            <Text style={styles.securityTitle}>Bank-Level Security</Text>
          </View>
          <Text style={styles.securityDescription}>
            Your card details are encrypted and never stored on your device
          </Text>
          <View style={styles.badgesRow}>
            <View style={styles.securityBadge}>
              <Ionicons name="lock-closed" size={12} color={Colors.gray[600]} />
              <Text style={styles.badgeText}>PCI DSS</Text>
            </View>
            <View style={styles.securityBadge}>
              <Ionicons
                name="checkmark-circle"
                size={12}
                color={Colors.gray[600]}
              />
              <Text style={styles.badgeText}>Verified</Text>
            </View>
          </View>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.gray[900],
  },
  secureIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  secureText: {
    fontSize: FontSizes.xs,
    color: Colors.primaryDark,
    fontWeight: "500",
  },
  webView: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    zIndex: 10,
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.gray[600],
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  errorTitle: {
    fontSize: FontSizes.xl,
    fontWeight: "600",
    color: Colors.gray[900],
  },
  errorMessage: {
    fontSize: FontSizes.md,
    color: Colors.gray[600],
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.md,
  },
  retryButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.white,
  },
  securityFooter: {
    padding: Spacing.lg,
    backgroundColor: Colors.primaryLight,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[100],
    gap: Spacing.xs,
  },
  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  securityTitle: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.primaryDark,
  },
  securityDescription: {
    fontSize: FontSizes.xs,
    color: Colors.gray[600],
    textAlign: "center",
  },
  badgesRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  securityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontSize: FontSizes.xs,
    color: Colors.gray[600],
    fontWeight: "500",
  },
});
