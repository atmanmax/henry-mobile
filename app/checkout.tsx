/**
 * Checkout Screen
 * WebView for secure checkout flow - High-security screen
 * 
 * This screen renders the Henry checkout experience in a WebView
 * to ensure PCI compliance and secure payment handling.
 */

import React, { useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { WebView } from 'react-native-webview';
import type { WebViewNavigation, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSizes } from '../src/constants';

export default function CheckoutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ url: string }>();
  const webViewRef = useRef<WebView>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(params.url || '');

  const checkoutUrl = params.url;

  const handleBack = useCallback(() => {
    if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    } else {
      // Confirm before leaving checkout
      Alert.alert(
        'Leave Checkout?',
        'Are you sure you want to leave? Your progress will be saved.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: () => router.back() },
        ]
      );
    }
  }, [canGoBack, router]);

  const handleClose = useCallback(() => {
    Alert.alert(
      'Leave Checkout?',
      'Are you sure you want to leave? Your progress will be saved.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => router.replace('/') },
      ]
    );
  }, [router]);

  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    setCurrentUrl(navState.url);

    // Handle checkout completion - check for success URL patterns
    const url = navState.url.toLowerCase();
    if (
      url.includes('/success') ||
      url.includes('/order-confirmed') ||
      url.includes('/thank-you') ||
      url.includes('order_complete=true')
    ) {
      // Checkout completed successfully
      Alert.alert(
        'Order Placed!',
        'Your order has been placed successfully.',
        [
          {
            text: 'Continue Shopping',
            onPress: () => router.replace('/'),
          },
        ]
      );
    }
  }, [router]);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      // Handle messages from the checkout page
      if (data.type === 'checkout_complete') {
        router.replace('/');
      } else if (data.type === 'checkout_error') {
        setError(data.message || 'An error occurred during checkout');
      }
    } catch {
      // Not a JSON message, ignore
    }
  }, [router]);

  const handleLoadStart = useCallback(() => {
    setLoading(true);
    setError(null);
  }, []);

  const handleLoadEnd = useCallback(() => {
    setLoading(false);
  }, []);

  const handleError = useCallback(() => {
    setLoading(false);
    setError('Failed to load checkout. Please try again.');
  }, []);

  const handleRetry = useCallback(() => {
    setError(null);
    webViewRef.current?.reload();
  }, []);

  if (!checkoutUrl) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={Colors.gray[900]} />
          </Pressable>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={styles.headerButton} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={48} color={Colors.red[600]} />
          <Text style={styles.errorTitle}>Invalid Checkout URL</Text>
          <Text style={styles.errorMessage}>
            Please try again from the cart or product page.
          </Text>
          <Pressable onPress={() => router.replace('/cart')} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Go to Cart</Text>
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
          gestureEnabled: false, // Prevent accidental swipe-back during checkout
        }}
      />

      <View style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <Pressable onPress={handleBack} style={styles.headerButton}>
            <Ionicons
              name={canGoBack ? 'arrow-back' : 'close'}
              size={24}
              color={Colors.gray[900]}
            />
          </Pressable>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Secure Checkout</Text>
            <View style={styles.secureIndicator}>
              <Ionicons name="lock-closed" size={12} color={Colors.primaryDark} />
              <Text style={styles.secureText}>Secure</Text>
            </View>
          </View>
          <Pressable onPress={handleClose} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={Colors.gray[900]} />
          </Pressable>
        </View>

        {/* Loading Overlay */}
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading secure checkout...</Text>
          </View>
        )}

        {/* Error State */}
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={48} color={Colors.red[600]} />
            <Text style={styles.errorTitle}>Unable to Load Checkout</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <Pressable onPress={handleRetry} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          /* WebView */
          <WebView
            ref={webViewRef}
            source={{ uri: checkoutUrl }}
            style={styles.webView}
            onNavigationStateChange={handleNavigationStateChange}
            onMessage={handleMessage}
            onLoadStart={handleLoadStart}
            onLoadEnd={handleLoadEnd}
            onError={handleError}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={false}
            scalesPageToFit={true}
            allowsBackForwardNavigationGestures={true}
            // Security settings
            incognito={false}
            cacheEnabled={true}
            thirdPartyCookiesEnabled={true}
            sharedCookiesEnabled={true}
            // Inject script to communicate with React Native
            injectedJavaScript={`
              (function() {
                // Listen for checkout events
                window.addEventListener('message', function(event) {
                  window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
                });
                
                // Notify that the page is ready
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'page_loaded' }));
              })();
              true;
            `}
          />
        )}

        {/* Security Footer */}
        <View style={[styles.securityFooter, { paddingBottom: insets.bottom + Spacing.sm }]}>
          <Ionicons name="shield-checkmark" size={14} color={Colors.gray[500]} />
          <Text style={styles.securityText}>
            Your payment information is encrypted and secure
          </Text>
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
    flexDirection: 'row',
    alignItems: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  secureIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  secureText: {
    fontSize: FontSizes.xs,
    color: Colors.primaryDark,
    fontWeight: '500',
  },
  webView: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    zIndex: 10,
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.gray[600],
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  errorTitle: {
    fontSize: FontSizes.xl,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  errorMessage: {
    fontSize: FontSizes.md,
    color: Colors.gray[600],
    textAlign: 'center',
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
    fontWeight: '600',
    color: Colors.white,
  },
  securityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.gray[50],
    borderTopWidth: 1,
    borderTopColor: Colors.gray[100],
  },
  securityText: {
    fontSize: FontSizes.xs,
    color: Colors.gray[500],
  },
});

