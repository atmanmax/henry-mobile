# Cart & Checkout Security Analysis

## Executive Summary

This document provides a comprehensive security analysis of the Cart and Checkout implementation in the Henry Mobile React Native application. The architecture separates concerns by using **native screens** for non-sensitive operations (cart display) and **WebView** for high-security operations (payment processing).

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Cart Screen Analysis](#cart-screen-analysis)
3. [Checkout WebView Analysis](#checkout-webview-analysis)
4. [Data Flow Security](#data-flow-security)
5. [Identified Security Issues](#identified-security-issues)
6. [Recommended Mitigations](#recommended-mitigations)
7. [Security Checklist](#security-checklist)

---

## Architecture Overview

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           MOBILE APP                                     │
│                                                                          │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────────┐ │
│  │   PRODUCT    │     │    CART      │     │   CHECKOUT WEBVIEW       │ │
│  │   DETAILS    │────>│   (Native)   │────>│   (PCI Compliant)        │ │
│  │   (Native)   │     │              │     │                          │ │
│  └──────────────┘     └──────────────┘     └──────────────────────────┘ │
│         │                    │                        │                  │
│         ▼                    ▼                        ▼                  │
│  ┌─────────────────────────────────────────────────────────────────────┐│
│  │                        HENRY SDK                                    ││
│  │  • Product Search/Details                                           ││
│  │  • Cart Operations (add, remove, list)                              ││
│  │  • Checkout URL Generation                                          ││
│  └─────────────────────────────────────────────────────────────────────┘│
│                                │                                         │
└────────────────────────────────┼─────────────────────────────────────────┘
                                 │
                                 ▼
                    ┌──────────────────────┐
                    │     HENRY API        │
                    │  (Server-side)       │
                    │                      │
                    │  • Cart Storage      │
                    │  • Checkout Session  │
                    │  • Payment Gateway   │
                    └──────────────────────┘
```

### Security Boundary Decisions

| Component      | Implementation | Security Level | Rationale         |
| -------------- | -------------- | -------------- | ----------------- |
| Product Browse | Native         | Low            | No sensitive data |
| Cart Display   | Native         | Low-Medium     | Product info only |
| Add to Cart    | Native → API   | Medium         | User ID required  |
| Checkout URL   | API Call       | Medium         | Server-generated  |
| Payment Entry  | WebView        | **High**       | PCI compliance    |
| Card Storage   | WebView        | **High**       | PCI compliance    |

---

## Cart Screen Analysis

### Implementation Details

The cart screen (`app/cart.tsx`) is implemented as a **native React Native screen** that:

1. Fetches cart items from Henry API
2. Displays product information (name, price, quantity, metadata)
3. Allows item removal
4. Triggers checkout flow

### Data Handled

```typescript
interface CartItem {
  productId: string; // Non-sensitive: Product identifier
  name: string; // Non-sensitive: Product name
  price: string | number; // Non-sensitive: Price display
  quantity: number; // Non-sensitive: Quantity
  productImageLink?: string; // Non-sensitive: Image URL
  productLink?: string; // Non-sensitive: Product URL
  metadata?: Record<string, string>; // Low-sensitivity: Variant info
}
```

### Security Characteristics

#### ✅ Positive Security Aspects

1. **No Payment Data**: Cart screen never handles card numbers, CVV, or payment tokens
2. **Server-Side Cart**: Cart data is stored server-side, not locally
3. **User ID Isolation**: Each user has isolated cart via `x-user-id` header
4. **Optimistic UI**: UI updates are synchronized with server state

#### ⚠️ Security Concerns

1. **User ID in AsyncStorage**: The user ID is stored in plain text
2. **No Request Signing**: API calls are not cryptographically signed
3. **Price Display Only**: Client-side subtotal is for display; server recalculates

### Cart Flow Code Analysis

```typescript
// 1. User ID Retrieval (from AsyncStorage)
const userId = usePersistentUserId();

// 2. Fetch Cart Items
const fetchItems = useCallback(async () => {
  if (!userId) return;

  const response = await getCartItems(userId); // API call

  if (!response.success) {
    throw new Error(response.message || "Failed to load cart");
  }

  setItems(response.data?.products ?? []);
}, [userId]);

// 3. Remove Item
const handleRemoveItem = useCallback(
  async (productId: string) => {
    if (!userId) return;

    const response = await removeFromCart(userId, productId);

    if (!response.success) {
      throw new Error(response.message || "Failed to remove item");
    }

    // Optimistic update after server confirmation
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  },
  [userId]
);

// 4. Initiate Checkout
const handleCheckout = useCallback(async () => {
  if (!userId || items.length === 0) return;

  const response = await createCheckout(userId); // Server generates URL

  if (!response.success || !response.data?.checkout_url) {
    throw new Error("Failed to initiate checkout");
  }

  // Navigate to secure WebView with server-provided URL
  router.push({
    pathname: "/checkout",
    params: { url: response.data.checkout_url },
  });
}, [userId, items.length, router]);
```

---

## Checkout WebView Analysis

### Why WebView?

The checkout is implemented using `react-native-webview` for critical security reasons:

1. **PCI DSS Compliance**: Card data never touches the mobile app code
2. **Hosted Payment Page**: Payment form is served from Henry's secure servers
3. **Tokenization**: Card data is tokenized server-side
4. **SSL/TLS**: WebView enforces HTTPS connections

### Implementation Details

```typescript
// Checkout WebView Configuration
<WebView
  ref={webViewRef}
  source={{ uri: checkoutUrl }} // Server-provided URL only
  // Essential Settings
  javaScriptEnabled={true} // Required for payment forms
  domStorageEnabled={true} // Required for session persistence
  // Cookie Settings
  thirdPartyCookiesEnabled={true} // Required for auth flows
  sharedCookiesEnabled={true} // Share session with payment gateway
  // Security Settings
  incognito={false} // Maintain session for checkout
  cacheEnabled={true} // Allow caching for performance
  // Navigation Control
  allowsBackForwardNavigationGestures={true}
  // Event Handlers
  onNavigationStateChange={handleNavigationStateChange}
  onMessage={handleMessage}
  onError={handleError}
  // Injected JavaScript for RN communication
  injectedJavaScript={`
    (function() {
      window.addEventListener('message', function(event) {
        window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
      });
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'page_loaded' }));
    })();
    true;
  `}
/>
```

### Security Features

#### Navigation State Monitoring

```typescript
const handleNavigationStateChange = useCallback(
  (navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    setCurrentUrl(navState.url);

    // Detect checkout completion by URL patterns
    const url = navState.url.toLowerCase();
    if (
      url.includes("/success") ||
      url.includes("/order-confirmed") ||
      url.includes("/thank-you") ||
      url.includes("order_complete=true")
    ) {
      Alert.alert("Order Placed!", "Your order has been placed successfully.");
    }
  },
  [router]
);
```

#### Exit Confirmation

```typescript
const handleBack = useCallback(() => {
  if (canGoBack && webViewRef.current) {
    webViewRef.current.goBack();
  } else {
    // Prevent accidental exit during payment
    Alert.alert(
      "Leave Checkout?",
      "Are you sure you want to leave? Your progress will be saved.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Leave", style: "destructive", onPress: () => router.back() },
      ]
    );
  }
}, [canGoBack, router]);
```

#### Gesture Prevention

```typescript
<Stack.Screen
  options={{
    headerShown: false,
    gestureEnabled: false, // Prevent swipe-to-dismiss during payment
  }}
/>
```

---

## Data Flow Security

### Add to Cart Flow

```
┌──────────────┐    ┌───────────────┐    ┌──────────────┐    ┌─────────────┐
│   User       │    │   Mobile App  │    │  Henry SDK   │    │ Henry API   │
│   Action     │    │               │    │              │    │             │
└──────────────┘    └───────────────┘    └──────────────┘    └─────────────┘
       │                    │                   │                   │
       │ Tap "Add to Cart"  │                   │                   │
       │───────────────────>│                   │                   │
       │                    │                   │                   │
       │                    │ Prepare request   │                   │
       │                    │ with productId,   │                   │
       │                    │ name, price, qty  │                   │
       │                    │──────────────────>│                   │
       │                    │                   │                   │
       │                    │                   │ POST /cart/add    │
       │                    │                   │ x-user-id header  │
       │                    │                   │──────────────────>│
       │                    │                   │                   │
       │                    │                   │    { success }    │
       │                    │                   │<──────────────────│
       │                    │                   │                   │
       │                    │    Result         │                   │
       │                    │<──────────────────│                   │
       │                    │                   │                   │
       │  Success feedback  │                   │                   │
       │<───────────────────│                   │                   │
```

### Checkout Flow

```
┌──────────────┐    ┌───────────────┐    ┌──────────────┐    ┌─────────────┐
│   User       │    │   Mobile App  │    │  Henry API   │    │  Payment    │
│              │    │               │    │              │    │  Gateway    │
└──────────────┘    └───────────────┘    └──────────────┘    └─────────────┘
       │                    │                   │                   │
       │ Tap "Checkout"     │                   │                   │
       │───────────────────>│                   │                   │
       │                    │                   │                   │
       │                    │ createCheckout()  │                   │
       │                    │ with userId       │                   │
       │                    │──────────────────>│                   │
       │                    │                   │                   │
       │                    │                   │ Generate session  │
       │                    │                   │ & checkout URL    │
       │                    │                   │                   │
       │                    │  checkout_url     │                   │
       │                    │<──────────────────│                   │
       │                    │                   │                   │
       │                    │ Open WebView      │                   │
       │                    │─────────────────────────────────────>│
       │                    │                   │                   │
       │  Payment form      │                   │                   │
       │  (in WebView)      │                   │                   │
       │<──────────────────────────────────────────────────────────│
       │                    │                   │                   │
       │ Enter card details │                   │                   │
       │ (never in native)  │                   │                   │
       │─────────────────────────────────────────────────────────>│
       │                    │                   │                   │
       │                    │                   │  Process payment  │
       │                    │                   │<─────────────────│
       │                    │                   │                   │
       │  Success redirect  │                   │                   │
       │<──────────────────────────────────────────────────────────│
       │                    │                   │                   │
       │                    │ Detect success    │                   │
       │                    │ URL pattern       │                   │
       │                    │                   │                   │
       │  Order confirmed   │                   │                   │
       │<───────────────────│                   │                   │
```

---

## Identified Security Issues

### 🔴 Critical Issues

#### 1. User ID Storage Without Encryption

**Location**: `src/hooks/usePersistentUserId.ts`

**Issue**: User ID is stored in AsyncStorage without encryption.

```typescript
// Current implementation - INSECURE
await AsyncStorage.setItem(StorageKeys.USER_ID, generated);
```

**Risk**: On rooted/jailbroken devices, AsyncStorage data can be extracted, allowing:

- Session hijacking
- Cart manipulation
- Order history access

**CVSS Score**: 6.5 (Medium)

---

#### 2. API Key Exposure in Client Bundle

**Location**: `src/constants/index.ts` and `src/services/henry.ts`

**Issue**: The Henry API key is bundled with the app.

```typescript
// API key accessible in JavaScript bundle
const apiKey = ApiConfig.HENRY_API_KEY;
```

**Risk**:

- API key extraction from decompiled APK/IPA
- Unauthorized API calls
- Quota exhaustion / billing attacks

**CVSS Score**: 7.5 (High)

---

#### 3. Checkout URL Passed via Route Params

**Location**: `app/cart.tsx` → `app/checkout.tsx`

**Issue**: The checkout URL is passed as a route parameter, visible in navigation state.

```typescript
router.push({
  pathname: "/checkout",
  params: { url: response.data.checkout_url },
});
```

**Risk**:

- URL exposure in app state dumps
- Potential checkout session hijacking if URL leaked

**CVSS Score**: 4.3 (Medium)

---

### 🟠 High Priority Issues

#### 4. No Certificate Pinning on WebView

**Location**: `app/checkout.tsx`

**Issue**: The WebView does not implement SSL certificate pinning.

```typescript
<WebView
  source={{ uri: checkoutUrl }}
  // No certificate pinning configured
/>
```

**Risk**: Man-in-the-middle attacks could intercept checkout traffic on compromised networks.

**CVSS Score**: 5.9 (Medium)

---

#### 5. JavaScript Injection Without Validation

**Location**: `app/checkout.tsx`

**Issue**: The injected JavaScript listens to all `message` events.

```typescript
injectedJavaScript={`
  (function() {
    window.addEventListener('message', function(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
    });
  })();
`}
```

**Risk**:

- Malicious iframes could send fake checkout events
- XSS in checkout page could trigger app actions

**CVSS Score**: 5.3 (Medium)

---

#### 6. URL Pattern Matching for Success Detection

**Location**: `app/checkout.tsx`

**Issue**: Success detection relies on URL substring matching.

```typescript
if (
  url.includes("/success") ||
  url.includes("/order-confirmed") ||
  url.includes("/thank-you") ||
  url.includes("order_complete=true")
) {
  // Treat as success
}
```

**Risk**:

- Attacker-controlled page with matching URL could fake success
- Phishing page could mimic success flow

**CVSS Score**: 4.8 (Medium)

---

### 🟡 Medium Priority Issues

#### 7. No Request Rate Limiting

**Location**: `src/services/henry.ts`

**Issue**: API calls have no client-side rate limiting.

**Risk**:

- Rapid add/remove cart operations
- Potential for abuse through automated scripts

**CVSS Score**: 3.7 (Low)

---

#### 8. Console Logging in Production

**Location**: Throughout service files

**Issue**: Error details are logged to console.

```typescript
console.error("Add to cart error:", error);
```

**Risk**: Sensitive information leakage on debuggable builds.

**CVSS Score**: 3.1 (Low)

---

#### 9. Missing Origin Validation for postMessage

**Location**: `app/checkout.tsx`

**Issue**: Messages from WebView are processed without origin validation.

```typescript
const handleMessage = useCallback(
  (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      // No origin check
      if (data.type === "checkout_complete") {
        router.replace("/");
      }
    } catch {
      // Silent fail
    }
  },
  [router]
);
```

**Risk**: Injected content could send fake completion messages.

**CVSS Score**: 4.0 (Medium)

---

#### 10. Third-Party Cookies Enabled

**Location**: `app/checkout.tsx`

**Issue**: Third-party cookies are enabled for checkout.

```typescript
thirdPartyCookiesEnabled={true}
sharedCookiesEnabled={true}
```

**Risk**:

- Privacy concerns
- Potential tracking
- Cookie-based CSRF in some scenarios

**CVSS Score**: 3.0 (Low) - Trade-off for functionality

---

## Recommended Mitigations

### Critical Fixes

#### 1. Encrypt User ID Storage

```typescript
// Use expo-secure-store instead of AsyncStorage
import * as SecureStore from "expo-secure-store";

async function saveUserId(userId: string) {
  await SecureStore.setItemAsync(StorageKeys.USER_ID, userId, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED,
  });
}

async function getUserId(): Promise<string | null> {
  return await SecureStore.getItemAsync(StorageKeys.USER_ID);
}
```

---

#### 2. Proxy API Calls Through Backend

Instead of exposing API key in client:

```typescript
// Backend proxy (recommended)
// Mobile app calls your backend
// Backend calls Henry API with server-side key

// Current (insecure)
client.products.search({ query });

// Recommended
fetch("https://your-backend.com/api/search", {
  method: "POST",
  body: JSON.stringify({ query }),
  headers: {
    Authorization: `Bearer ${userToken}`, // Your auth
  },
});
```

---

#### 3. Use Deep Link for Checkout Return

```typescript
// Instead of route params, use secure deep linking
const handleCheckout = async () => {
  const response = await createCheckout(userId);

  if (response.success && response.data?.checkout_url) {
    // Store checkout session ID securely
    await SecureStore.setItemAsync("checkout_session", sessionId);

    // Open in system browser with deep link return
    await Linking.openURL(response.data.checkout_url);
  }
};

// Handle deep link return
Linking.addEventListener("url", ({ url }) => {
  if (url.includes("henrymobile://checkout-complete")) {
    // Verify session server-side before showing success
    verifyCheckoutSession();
  }
});
```

---

### High Priority Fixes

#### 4. Implement Certificate Pinning

```typescript
import { WebView } from "react-native-webview";

<WebView
  source={{ uri: checkoutUrl }}
  onSslError={(event) => {
    // Reject all SSL errors - don't allow bypass
    event.preventDefault();
    setError("Security certificate error");
  }}
  // For true pinning, use native module with cert hashes
/>;
```

For production, implement native certificate pinning using:

- iOS: `TrustKit`
- Android: `OkHttp CertificatePinner`

---

#### 5. Validate Message Origin

```typescript
const ALLOWED_ORIGINS = ["https://checkout.henry.ai", "https://pay.henry.ai"];

const handleMessage = useCallback(
  (event: WebViewMessageEvent) => {
    // The URL where the message originated
    const messageOrigin = currentUrl;

    // Validate origin
    const isAllowedOrigin = ALLOWED_ORIGINS.some((origin) =>
      messageOrigin.startsWith(origin)
    );

    if (!isAllowedOrigin) {
      console.warn("Message from unauthorized origin:", messageOrigin);
      return;
    }

    try {
      const data = JSON.parse(event.nativeEvent.data);
      // Process trusted message
    } catch {
      // Invalid JSON
    }
  },
  [currentUrl]
);
```

---

#### 6. Server-Side Success Verification

```typescript
const handleNavigationStateChange = useCallback(
  async (navState: WebViewNavigation) => {
    const url = navState.url.toLowerCase();

    // Extract order ID from URL instead of trusting URL pattern
    const orderIdMatch = url.match(/order[_-]?id=([a-zA-Z0-9]+)/);

    if (orderIdMatch) {
      const orderId = orderIdMatch[1];

      // Verify with server
      const verification = await verifyOrder(orderId, userId);

      if (verification.success && verification.status === "completed") {
        Alert.alert("Order Placed!", "Your order has been confirmed.");
        router.replace("/");
      }
    }
  },
  [router, userId]
);
```

---

### Medium Priority Fixes

#### 7. Add Rate Limiting

```typescript
const rateLimiter = {
  lastCall: 0,
  minInterval: 1000, // 1 second

  canProceed(): boolean {
    const now = Date.now();
    if (now - this.lastCall < this.minInterval) {
      return false;
    }
    this.lastCall = now;
    return true;
  },
};

export async function addToCart(userId: string, request: AddToCartRequest) {
  if (!rateLimiter.canProceed()) {
    return { success: false, error: "Please wait before trying again" };
  }

  // Proceed with API call
}
```

---

#### 8. Disable Console Logging in Production

```typescript
// src/utils/logger.ts
const IS_DEV = __DEV__;

export const logger = {
  error: (message: string, ...args: any[]) => {
    if (IS_DEV) {
      console.error(message, ...args);
    }
    // In production, send to error tracking service
    // Sentry.captureException(new Error(message));
  },

  warn: (message: string, ...args: any[]) => {
    if (IS_DEV) {
      console.warn(message, ...args);
    }
  },
};
```

---

## Security Checklist

### Pre-Release Checklist

| Item                             | Status             | Priority |
| -------------------------------- | ------------------ | -------- |
| User ID stored in SecureStore    | ❌ Not Implemented | Critical |
| API key not in client bundle     | ❌ Not Implemented | Critical |
| Certificate pinning enabled      | ❌ Not Implemented | High     |
| Message origin validation        | ❌ Not Implemented | High     |
| Server-side order verification   | ❌ Not Implemented | High     |
| Rate limiting on API calls       | ❌ Not Implemented | Medium   |
| Production logging disabled      | ❌ Not Implemented | Medium   |
| Deep linking for checkout return | ❌ Not Implemented | Medium   |
| Error messages sanitized         | ⚠️ Partial         | Low      |
| WebView error handling           | ✅ Implemented     | -        |
| Exit confirmation dialogs        | ✅ Implemented     | -        |
| Gesture prevention in checkout   | ✅ Implemented     | -        |
| Loading states and UX            | ✅ Implemented     | -        |

### Runtime Security Checks

```typescript
// Add to app initialization
const performSecurityChecks = async () => {
  // 1. Check for jailbreak/root
  if (await isDeviceCompromised()) {
    Alert.alert(
      "Security Warning",
      "This device may be compromised. Payment features are disabled."
    );
    return false;
  }

  // 2. Check for debugger
  if (__DEV__ === false && isDebuggerAttached()) {
    // Log security event
    return false;
  }

  // 3. Verify app signature (Android)
  if (Platform.OS === "android" && !(await verifyAppSignature())) {
    return false;
  }

  return true;
};
```

---

## Summary

The current implementation provides a **reasonable baseline security** for a demo application by:

1. ✅ Using WebView for payment processing (PCI compliance)
2. ✅ Server-side cart storage
3. ✅ Confirmation dialogs before leaving checkout
4. ✅ Preventing accidental gestures during checkout

However, **production deployment requires addressing**:

1. 🔴 Encrypted storage for user credentials
2. 🔴 Backend proxy for API key protection
3. 🟠 Certificate pinning for WebView
4. 🟠 Origin validation for WebView messages
5. 🟠 Server-side order verification

The security posture is suitable for development/demo but should not be considered production-ready without implementing the recommended mitigations.

---

## References

- [PCI DSS Mobile Payment Guidelines](https://www.pcisecuritystandards.org/)
- [OWASP Mobile Security Testing Guide](https://owasp.org/www-project-mobile-security-testing-guide/)
- [React Native Security Best Practices](https://reactnative.dev/docs/security)
- [Expo SecureStore Documentation](https://docs.expo.dev/versions/latest/sdk/securestore/)
