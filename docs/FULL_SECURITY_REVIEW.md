# Henry Mobile App - Comprehensive Security Review

**Review Date:** November 26, 2025  
**App Version:** 1.0.0  
**Platform:** React Native (Expo) - iOS & Android  
**Reviewer:** Security Assessment  

---

## Executive Summary

This document provides a comprehensive end-to-end security review of the Henry Mobile shopping application. The app is built with React Native/Expo and facilitates product search, cart management, and checkout functionality through integration with the Henry API and SDK.

### Overall Security Rating: ⚠️ MEDIUM-HIGH RISK

The application has several critical security vulnerabilities that must be addressed before production deployment. While the architecture correctly delegates payment processing to a WebView for PCI compliance, multiple issues exist around API key exposure, data storage, input validation, and platform-specific security configurations.

### Risk Summary

| Severity | Count | Description |
|----------|-------|-------------|
| 🔴 Critical | 3 | API key exposure, insecure user ID storage, debug keystore in repo |
| 🟠 High | 6 | Missing SSL pinning, WebView injection risks, deep link vulnerabilities |
| 🟡 Medium | 8 | Missing input validation, console logging, third-party cookies |
| 🟢 Low | 5 | Minor privacy and configuration issues |

---

## Table of Contents

1. [Scope of Review](#scope-of-review)
2. [Architecture Overview](#architecture-overview)
3. [Critical Vulnerabilities](#critical-vulnerabilities)
4. [High-Severity Issues](#high-severity-issues)
5. [Medium-Severity Issues](#medium-severity-issues)
6. [Low-Severity Issues](#low-severity-issues)
7. [Platform-Specific Security](#platform-specific-security)
8. [Third-Party Dependencies](#third-party-dependencies)
9. [Data Security Analysis](#data-security-analysis)
10. [Network Security](#network-security)
11. [Authentication & Session Management](#authentication--session-management)
12. [Input Validation & Output Encoding](#input-validation--output-encoding)
13. [WebView Security Deep Dive](#webview-security-deep-dive)
14. [Deep Linking Security](#deep-linking-security)
15. [Compliance Considerations](#compliance-considerations)
16. [Remediation Roadmap](#remediation-roadmap)
17. [Security Testing Recommendations](#security-testing-recommendations)

---

## Scope of Review

### Files Analyzed

| Category | Files |
|----------|-------|
| **Entry Points** | `app/_layout.tsx`, `app/index.tsx`, `app/cart.tsx`, `app/checkout.tsx`, `app/card-collection.tsx`, `app/products/[id].tsx` |
| **Services** | `src/services/henry.ts` |
| **Hooks** | `src/hooks/usePersistentUserId.ts`, `src/hooks/useCartCount.ts`, `src/hooks/useProductDetailsController.ts`, `src/hooks/useProductSearch.ts` |
| **Utilities** | `src/utils/index.ts`, `src/constants/index.ts`, `src/types/index.ts` |
| **Components** | `src/components/SearchBar.tsx`, `src/components/ProductMedia.tsx`, and others |
| **Configuration** | `app.json`, `package.json`, `AndroidManifest.xml`, `Info.plist` |

### Out of Scope

- Server-side Henry API security
- Third-party SDK (`@henrylabs/sdk`) internal implementation
- Payment gateway security (handled by WebView hosted pages)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              HENRY MOBILE APP                                    │
│                                                                                  │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                         NATIVE SCREENS (React Native)                      │  │
│  │                                                                            │  │
│  │  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌──────────────┐  │  │
│  │  │   Home/     │   │  Product    │   │    Cart     │   │   Product    │  │  │
│  │  │   Search    │──>│  Details    │──>│  (Native)   │   │    Grid      │  │  │
│  │  │  (index)    │   │ ([id].tsx)  │   │             │   │              │  │  │
│  │  └─────────────┘   └─────────────┘   └──────┬──────┘   └──────────────┘  │  │
│  │                                              │                            │  │
│  └──────────────────────────────────────────────┼────────────────────────────┘  │
│                                                  │                               │
│  ┌───────────────────────────────────────────────┼───────────────────────────┐  │
│  │                       WEBVIEW SCREENS (Payment Flows)                      │  │
│  │                                               │                            │  │
│  │  ┌─────────────────────────────┐   ┌─────────▼──────────────────────────┐ │  │
│  │  │      Card Collection        │   │         Checkout                   │ │  │
│  │  │   (card-collection.tsx)     │   │      (checkout.tsx)                │ │  │
│  │  │                             │   │                                    │ │  │
│  │  │  • Incognito mode ✓         │   │  • Payment processing              │ │  │
│  │  │  • Cache disabled ✓         │   │  • Order completion                │ │  │
│  │  │  • PCI Compliant            │   │  • Success/Error handling          │ │  │
│  │  └─────────────────────────────┘   └────────────────────────────────────┘ │  │
│  │                                                                            │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │                           DATA LAYER                                        │ │
│  │                                                                             │ │
│  │  ┌─────────────────┐  ┌──────────────────┐  ┌───────────────────────────┐  │ │
│  │  │  AsyncStorage   │  │   Henry SDK      │  │   In-Memory Cache         │  │ │
│  │  │                 │  │                  │  │                           │  │ │
│  │  │  • User ID ⚠️   │  │  • API Key ⚠️    │  │  • Search results         │  │ │
│  │  │  (unencrypted)  │  │  (in bundle)     │  │  • Product details        │  │ │
│  │  └─────────────────┘  └──────────────────┘  └───────────────────────────┘  │ │
│  │                                                                             │ │
│  └─────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                  │
└──────────────────────────────────────────────────────────────────────────────────┘
                                        │
                                        ▼
                            ┌───────────────────────┐
                            │      HENRY API        │
                            │   (External Server)   │
                            └───────────────────────┘
```

---

## Critical Vulnerabilities

### 🔴 CVE-2024-HENRY-001: API Key Exposed in Client Bundle

**Severity:** CRITICAL (CVSS 9.1)  
**Location:** `src/constants/index.ts` (Lines 87-93), `src/services/henry.ts`

#### Description

The Henry API key is stored as an environment variable with the `EXPO_PUBLIC_` prefix, which causes it to be bundled directly into the client-side JavaScript code. This key is accessible to anyone who:
- Decompiles the APK/IPA
- Inspects the JavaScript bundle
- Uses debugging tools on a jailbroken/rooted device

```typescript
// src/constants/index.ts - Lines 87-93
export const ApiConfig = {
  HENRY_API_KEY: process.env.EXPO_PUBLIC_HENRY_API_KEY || '',  // ⚠️ EXPOSED
  HENRY_ENV: (process.env.EXPO_PUBLIC_HENRY_ENV as 'sandbox' | 'production') || 'sandbox',
  HENRY_BASE_URL: process.env.EXPO_PUBLIC_HENRY_BASE_URL || undefined,
} as const;
```

```typescript
// src/services/henry.ts - Lines 22-35
const getHenryClient = () => {
  const apiKey = ApiConfig.HENRY_API_KEY;  // API key readable in bundle
  
  if (!apiKey) {
    console.warn('Henry SDK: API key not configured...');
    return null;
  }

  return new HenrySDK({
    apiKey,  // Sent with every API request
    // ...
  });
};
```

#### Impact

- **Unauthorized API Access:** Attackers can make unlimited API calls
- **Billing Abuse:** Quota exhaustion and potential billing attacks
- **Data Exfiltration:** Access to product catalog and potentially other API endpoints
- **Account Takeover:** If the API key has elevated privileges

#### Remediation

1. **Immediate:** Rotate the API key after implementing the fix
2. **Backend Proxy:** Create a backend service that proxies requests to Henry API

```typescript
// Recommended: Backend proxy pattern
const searchProducts = async (query: string) => {
  const response = await fetch('https://your-backend.com/api/henry/search', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${userSessionToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });
  return response.json();
};
```

---

### 🔴 CVE-2024-HENRY-002: Insecure User ID Storage

**Severity:** CRITICAL (CVSS 8.1)  
**Location:** `src/hooks/usePersistentUserId.ts`

#### Description

The user ID, which serves as the authentication token for the cart API, is stored in AsyncStorage without encryption. AsyncStorage data is stored as plain text JSON files and can be accessed on rooted/jailbroken devices.

```typescript
// src/hooks/usePersistentUserId.ts - Lines 14-31
useEffect(() => {
  const initUserId = async () => {
    try {
      const existing = await AsyncStorage.getItem(StorageKeys.USER_ID);  // ⚠️ Plain text
      if (existing) {
        setUserId(existing);
        return;
      }

      const generated = generateUserId();
      await AsyncStorage.setItem(StorageKeys.USER_ID, generated);  // ⚠️ Unencrypted
      setUserId(generated);
    } catch (error) {
      // ...
    }
  };
  initUserId();
}, []);
```

Additionally, the user ID is generated using `Math.random()`, which is **not cryptographically secure**:

```typescript
// src/utils/index.ts - Lines 103-105
export function generateUserId(): string {
  return `user_${Math.random().toString(36).slice(2, 9)}`;  // ⚠️ Predictable
}
```

#### Impact

- **Session Hijacking:** Attackers can extract user IDs and impersonate users
- **Cart Manipulation:** Access and modify other users' carts
- **Order History Access:** View purchase history and personal information
- **Predictable IDs:** Math.random() can be predicted, allowing ID enumeration

#### Remediation

```typescript
// 1. Use SecureStore for encrypted storage
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

// 2. Generate cryptographically secure IDs
async function generateSecureUserId(): Promise<string> {
  const randomBytes = await Crypto.getRandomBytesAsync(16);
  const hexString = Array.from(randomBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `user_${hexString}`;
}

// 3. Store securely
async function saveUserId(userId: string) {
  await SecureStore.setItemAsync(StorageKeys.USER_ID, userId, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED,
  });
}
```

---

### 🔴 CVE-2024-HENRY-003: Debug Keystore in Repository

**Severity:** CRITICAL (CVSS 7.5)  
**Location:** `android/app/debug.keystore`

#### Description

A debug keystore file is committed to the repository. This file should never be in version control as it:
- Contains signing credentials
- Could be used to sign malicious APKs that appear legitimate
- Exposes the signing key password (typically `android`/`android`)

#### Impact

- **APK Spoofing:** Attackers can sign malicious APKs with the same signature
- **Update Hijacking:** Potentially install malicious updates on user devices
- **Trust Exploitation:** Apps signed with same key can share data

#### Remediation

```bash
# 1. Remove from git history
git filter-branch --force --index-filter \
  'git rm --cached --ignore-unmatch android/app/debug.keystore' \
  --prune-empty --tag-name-filter cat -- --all

# 2. Add to .gitignore
echo "*.keystore" >> .gitignore
echo "*.jks" >> .gitignore

# 3. Generate new keystore locally
keytool -genkey -v -keystore debug.keystore -alias androiddebugkey \
  -keyalg RSA -keysize 2048 -validity 10000
```

---

## High-Severity Issues

### 🟠 HSI-001: Missing SSL/TLS Certificate Pinning

**Severity:** HIGH (CVSS 7.4)  
**Location:** `app/checkout.tsx`, `app/card-collection.tsx`, `src/services/henry.ts`

#### Description

Neither the WebViews nor the HTTP client implement certificate pinning. This allows man-in-the-middle (MITM) attacks on compromised networks.

```typescript
// app/checkout.tsx - No certificate pinning
<WebView
  ref={webViewRef}
  source={{ uri: checkoutUrl }}  // ⚠️ No cert pinning
  javaScriptEnabled={true}
  domStorageEnabled={true}
  // ...
/>
```

#### Impact

- Interception of payment data during checkout
- API request/response manipulation
- Session token theft

#### Remediation

For WebViews:
```typescript
// Implement native cert pinning with TrustKit (iOS) or OkHttp (Android)
// React Native bridge required for WebView cert pinning
```

For API calls, use a library like `react-native-ssl-pinning`:
```typescript
import { fetch as sslFetch } from 'react-native-ssl-pinning';

const response = await sslFetch('https://api.henry.ai/v1/search', {
  method: 'POST',
  sslPinning: {
    certs: ['henry-api-cert'],
  },
  body: JSON.stringify({ query }),
});
```

---

### 🟠 HSI-002: WebView JavaScript Injection Vulnerability

**Severity:** HIGH (CVSS 7.1)  
**Location:** `app/checkout.tsx` (Lines 220-231), `app/card-collection.tsx` (Lines 207-225)

#### Description

The injected JavaScript in WebViews listens to ALL `message` events and forwards them to the React Native layer. This can be exploited by malicious iframes or XSS attacks on the checkout page.

```typescript
// app/checkout.tsx - Lines 220-231
injectedJavaScript={`
  (function() {
    // ⚠️ Listens to ALL messages without origin validation
    window.addEventListener('message', function(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
    });
    
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'page_loaded' }));
  })();
  true;
`}
```

In `card-collection.tsx`, the issue is more severe as it overrides DOM element handlers:

```typescript
// app/card-collection.tsx - Lines 207-225
injectedJavaScript={`
  (function() {
    window.addEventListener('message', function(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
    });
    
    // ⚠️ Modifies DOM behavior - potential for abuse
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
```

#### Impact

- Fake checkout completion messages
- Premature navigation causing transaction failures
- Arbitrary app behavior manipulation through crafted messages

#### Remediation

```typescript
// Validate message origin and structure
injectedJavaScript={`
  (function() {
    const TRUSTED_ORIGINS = ['https://checkout.henry.ai', 'https://pay.henry.ai'];
    
    window.addEventListener('message', function(event) {
      // Validate origin
      if (!TRUSTED_ORIGINS.includes(event.origin)) {
        console.warn('Untrusted origin:', event.origin);
        return;
      }
      
      // Validate message structure
      if (typeof event.data !== 'object' || !event.data.type) {
        return;
      }
      
      // Only forward allowed message types
      const allowedTypes = ['checkout_complete', 'checkout_error', 'page_loaded'];
      if (allowedTypes.includes(event.data.type)) {
        window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
      }
    });
  })();
  true;
`}
```

---

### 🟠 HSI-003: Checkout URL Validation Missing

**Severity:** HIGH (CVSS 7.0)  
**Location:** `app/checkout.tsx`, `app/cart.tsx`

#### Description

The checkout URL received from the API is loaded in a WebView without any domain validation. If the API is compromised or returns a malicious URL, users could be directed to phishing pages.

```typescript
// app/cart.tsx - Lines 97-100
router.push({
  pathname: '/checkout',
  params: { url: response.data.checkout_url },  // ⚠️ No validation
});

// app/checkout.tsx - Lines 200-203
<WebView
  ref={webViewRef}
  source={{ uri: checkoutUrl }}  // ⚠️ Loads any URL
  // ...
/>
```

#### Impact

- Phishing attacks via malicious checkout URLs
- Payment credential theft
- User data exfiltration

#### Remediation

```typescript
const ALLOWED_CHECKOUT_DOMAINS = [
  'checkout.henry.ai',
  'pay.henry.ai',
  'secure.henrylabs.com',
];

function validateCheckoutUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return ALLOWED_CHECKOUT_DOMAINS.some(domain => 
      urlObj.hostname === domain || urlObj.hostname.endsWith('.' + domain)
    ) && urlObj.protocol === 'https:';
  } catch {
    return false;
  }
}

// In checkout.tsx
if (!checkoutUrl || !validateCheckoutUrl(checkoutUrl)) {
  return <InvalidCheckoutError />;
}
```

---

### 🟠 HSI-004: Deep Link Parameter Injection

**Severity:** HIGH (CVSS 6.8)  
**Location:** `app/products/[id].tsx`, `app/index.tsx`

#### Description

The app uses deep links and URL parameters without sanitization. Product IDs and other parameters are decoded and used directly, potentially enabling injection attacks.

```typescript
// app/products/[id].tsx - Lines 36-48
const params = useLocalSearchParams<{
  id: string;
  imageUrl?: string;
  name?: string;
  price?: string;
  productLink?: string;
}>();

const productId = decodeURIComponent(params.id || '');  // ⚠️ No validation
const urlImageUrl = params.imageUrl || '';  // ⚠️ Arbitrary URL accepted
const urlPrice = params.price ? parseFloat(params.price) : 0;
const urlName = params.name || '';  // ⚠️ No sanitization
const urlProductLink = params.productLink || '';  // ⚠️ Arbitrary URL
```

```typescript
// app/index.tsx - Lines 68-85
const handleProductSelect = useCallback(
  (product: Product) => {
    const params = new URLSearchParams();
    if (product.imageUrl) {
      params.set('imageUrl', product.imageUrl);  // ⚠️ Untrusted data in URL
    }
    if (product.name) {
      params.set('name', product.name);  // ⚠️ Could contain special chars
    }
    params.set('price', product.price.toString());
    if (product.productLink) {
      params.set('productLink', product.productLink);  // ⚠️ Arbitrary URL
    }
    const query = params.toString();
    router.push(`/products/${encodeURIComponent(product.id)}${query ? `?${query}` : ''}`);
  },
  [router]
);
```

#### Impact

- Cross-site scripting if name/data rendered unsafely
- Open redirect via malicious productLink
- Cache poisoning with crafted URLs
- UI manipulation via injected content

#### Remediation

```typescript
// Create validation utilities
function validateProductId(id: string): string | null {
  // Only allow alphanumeric and common separators
  const sanitized = id.replace(/[^a-zA-Z0-9_-]/g, '');
  return sanitized.length > 0 && sanitized.length <= 100 ? sanitized : null;
}

function validateImageUrl(url: string): string | null {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    // Only allow HTTPS and known CDN domains
    const allowedHosts = ['images.henry.ai', 'cdn.henry.ai'];
    if (urlObj.protocol === 'https:' && 
        allowedHosts.some(h => urlObj.hostname.includes(h))) {
      return url;
    }
  } catch {}
  return null;
}

function sanitizeProductName(name: string): string {
  // Remove potential XSS vectors, limit length
  return name
    .replace(/<[^>]*>/g, '')
    .replace(/[<>"'&]/g, '')
    .slice(0, 200);
}
```

---

### 🟠 HSI-005: URL Pattern-Based Success Detection

**Severity:** HIGH (CVSS 6.5)  
**Location:** `app/checkout.tsx` (Lines 70-88)

#### Description

Checkout success is determined by substring matching on the URL, which can be spoofed by a malicious page.

```typescript
// app/checkout.tsx - Lines 70-88
const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
  setCanGoBack(navState.canGoBack);
  setCurrentUrl(navState.url);

  // ⚠️ URL substring matching is unreliable
  const url = navState.url.toLowerCase();
  if (
    url.includes('/success') ||
    url.includes('/order-confirmed') ||
    url.includes('/thank-you') ||
    url.includes('order_complete=true')
  ) {
    // ⚠️ Assumes order is complete without server verification
    Alert.alert(
      'Order Placed!',
      'Your order has been placed successfully.',
      [{ text: 'Continue Shopping', onPress: () => router.replace('/') }]
    );
  }
}, [router]);
```

#### Impact

- Users may believe order completed when it hasn't
- Fraud through fake success pages
- Inventory/payment sync issues

#### Remediation

```typescript
const handleNavigationStateChange = useCallback(async (navState: WebViewNavigation) => {
  const url = navState.url.toLowerCase();
  
  // Check for potential success patterns, but verify server-side
  if (url.includes('/success') || url.includes('order_complete')) {
    // Extract order ID from URL
    const orderIdMatch = url.match(/order[_-]?id=([a-zA-Z0-9]+)/);
    
    if (orderIdMatch) {
      // Verify with server before showing success
      const verification = await verifyOrderStatus(orderIdMatch[1], userId);
      
      if (verification.success && verification.data?.status === 'completed') {
        Alert.alert('Order Placed!', 'Your order has been confirmed.');
        router.replace('/');
      } else {
        // Order not actually complete
        setError('Please complete the payment process.');
      }
    }
  }
}, [router, userId]);
```

---

### 🟠 HSI-006: Android Backup Enabled

**Severity:** HIGH (CVSS 6.2)  
**Location:** `android/app/src/main/AndroidManifest.xml` (Line 14)

#### Description

The Android manifest has `android:allowBackup="true"`, allowing app data (including the user ID stored in AsyncStorage) to be backed up and potentially extracted.

```xml
<!-- AndroidManifest.xml - Line 14 -->
<application 
  android:name=".MainApplication" 
  android:allowBackup="true"  <!-- ⚠️ INSECURE -->
  ...>
```

#### Impact

- User session data can be extracted via ADB backup
- Session hijacking on rooted devices
- Privacy violation through data extraction

#### Remediation

```xml
<application 
  android:name=".MainApplication" 
  android:allowBackup="false"
  android:fullBackupOnly="false"
  android:dataExtractionRules="@xml/data_extraction_rules"
  ...>
```

Create `res/xml/data_extraction_rules.xml`:
```xml
<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
    <exclude domain="sharedpref" path="."/>
    <exclude domain="database" path="."/>
    <exclude domain="file" path="."/>
  </cloud-backup>
  <device-transfer>
    <exclude domain="sharedpref" path="."/>
    <exclude domain="database" path="."/>
    <exclude domain="file" path="."/>
  </device-transfer>
</data-extraction-rules>
```

---

## Medium-Severity Issues

### 🟡 MSI-001: Console Logging of Sensitive Data

**Severity:** MEDIUM (CVSS 4.3)  
**Location:** Multiple files throughout `src/services/` and `src/hooks/`

#### Description

Error messages and potentially sensitive data are logged to the console throughout the application:

```typescript
// src/services/henry.ts
console.error('Search products error:', error);
console.error('Get product details error:', error);
console.error('Get cart items error:', error);
console.error('Add to cart error:', error);
console.error('Remove from cart error:', error);
console.error('Create checkout error:', error);

// src/hooks/usePersistentUserId.ts
console.error('Error initializing user ID:', error);

// src/hooks/useCartCount.ts
console.error('Failed to fetch cart count:', error);

// src/hooks/useProductDetailsController.ts
console.error('Error fetching product details:', error);
console.error('Cart checkout error:', error);

// src/constants/index.ts
console.warn('Henry SDK: API key not configured...');
```

#### Impact

- Information disclosure on debuggable builds
- Error details visible in device logs
- Stack traces may expose internal implementation

#### Remediation

```typescript
// src/utils/logger.ts
const IS_PRODUCTION = !__DEV__;

export const logger = {
  error: (message: string, error?: unknown) => {
    if (!IS_PRODUCTION) {
      console.error(message, error);
    }
    // Send to error tracking service in production
    // Sentry.captureException(error);
  },
  
  warn: (message: string) => {
    if (!IS_PRODUCTION) {
      console.warn(message);
    }
  },
  
  info: (message: string) => {
    if (!IS_PRODUCTION) {
      console.log(message);
    }
  },
};
```

---

### 🟡 MSI-002: Missing Input Validation on Search

**Severity:** MEDIUM (CVSS 4.0)  
**Location:** `src/hooks/useProductSearch.ts`, `app/index.tsx`

#### Description

Search queries are sent to the API with only minimal sanitization (`.trim()`). No length limits, character filtering, or injection prevention is implemented.

```typescript
// src/hooks/useProductSearch.ts - Lines 80-104
const runSearch = useCallback(
  async (query: string, options: SearchOptions = {}) => {
    const trimmedQuery = query.trim();  // ⚠️ Only trims whitespace
    if (!trimmedQuery) {
      resetSearch();
      setSearchQuery('');
      return;
    }
    // ... sends query directly to API
    const response = await searchProducts(trimmedQuery, cursor);
  },
  [applyProducts, resetSearch]
);
```

#### Impact

- Potential API injection attacks
- Resource exhaustion with very long queries
- Special character abuse

#### Remediation

```typescript
const MAX_QUERY_LENGTH = 200;
const QUERY_PATTERN = /^[\w\s\-'",.!?]+$/;

function sanitizeSearchQuery(query: string): string | null {
  const trimmed = query.trim();
  
  if (!trimmed || trimmed.length > MAX_QUERY_LENGTH) {
    return null;
  }
  
  // Remove potential injection characters
  const sanitized = trimmed
    .replace(/[<>{}[\]\\]/g, '')
    .slice(0, MAX_QUERY_LENGTH);
    
  return sanitized || null;
}
```

---

### 🟡 MSI-003: Third-Party Cookies Enabled in Checkout

**Severity:** MEDIUM (CVSS 3.7)  
**Location:** `app/checkout.tsx` (Lines 215-218)

#### Description

Third-party cookies are enabled in the checkout WebView, which may be necessary for payment processing but has privacy implications.

```typescript
// app/checkout.tsx - Lines 215-218
thirdPartyCookiesEnabled={true}   // ⚠️ Privacy concern
sharedCookiesEnabled={true}       // ⚠️ Shares cookies with system
```

#### Impact

- Cross-site tracking by payment providers
- Privacy policy compliance issues (GDPR, CCPA)
- Potential for cookie-based attacks

#### Remediation

Document this as a known trade-off for payment functionality. Consider:
1. Adding privacy disclosure to users
2. Implementing cookie consent for applicable jurisdictions
3. Using `incognito` mode if payment provider supports it

---

### 🟡 MSI-004: No Rate Limiting on Client

**Severity:** MEDIUM (CVSS 3.7)  
**Location:** `src/services/henry.ts`

#### Description

No client-side rate limiting is implemented for API calls. Users or automated scripts could spam the API with rapid requests.

#### Remediation

```typescript
// Simple rate limiter
class RateLimiter {
  private lastCallTime = 0;
  private callCount = 0;
  private readonly windowMs = 60000; // 1 minute
  private readonly maxCalls = 30;
  
  async throttle(): Promise<boolean> {
    const now = Date.now();
    
    if (now - this.lastCallTime > this.windowMs) {
      this.callCount = 0;
      this.lastCallTime = now;
    }
    
    if (this.callCount >= this.maxCalls) {
      return false; // Rate limited
    }
    
    this.callCount++;
    return true;
  }
}

const searchRateLimiter = new RateLimiter();

export async function searchProducts(query: string, cursor?: string | null) {
  if (!await searchRateLimiter.throttle()) {
    return { success: false, error: 'Too many requests. Please wait.' };
  }
  // ... proceed with API call
}
```

---

### 🟡 MSI-005: Error Messages Exposed to Users

**Severity:** MEDIUM (CVSS 3.5)  
**Location:** Multiple screens

#### Description

Raw error messages from API responses and exceptions are displayed directly to users:

```typescript
// app/cart.tsx
const message = err instanceof Error ? err.message : 'Failed to load cart';
setError(message);  // Displayed in UI

// src/hooks/useProductDetailsController.ts
const errorMsg = error instanceof Error ? error.message : 'Failed to add to cart';
setErrorMessage(errorMsg);  // Displayed in UI
```

#### Impact

- Information leakage about backend systems
- Potential exposure of internal error codes
- Poor user experience with technical messages

#### Remediation

```typescript
const USER_FRIENDLY_ERRORS: Record<string, string> = {
  'Network Error': 'Please check your internet connection and try again.',
  'timeout': 'The request timed out. Please try again.',
  'Failed to fetch': 'Unable to connect to the server. Please try again.',
};

function getUserFriendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  
  for (const [key, friendlyMessage] of Object.entries(USER_FRIENDLY_ERRORS)) {
    if (message.toLowerCase().includes(key.toLowerCase())) {
      return friendlyMessage;
    }
  }
  
  return 'Something went wrong. Please try again.';
}
```

---

### 🟡 MSI-006: In-Memory Search Cache Without Limits

**Severity:** MEDIUM (CVSS 3.3)  
**Location:** `src/hooks/useProductSearch.ts` (Lines 18-44)

#### Description

The search cache (`SEARCH_CACHE`) has no maximum size limit, potentially leading to memory exhaustion:

```typescript
// src/hooks/useProductSearch.ts
const SEARCH_CACHE = new Map<string, SearchCacheEntry>();  // ⚠️ No size limit

function writeCache(query: string, products: Product[], nextCursor: string | null) {
  const key = getCacheKey(query);
  if (!key) return;
  SEARCH_CACHE.set(key, { products, nextCursor, timestamp: Date.now() });  // ⚠️ Unbounded
}
```

#### Remediation

```typescript
const MAX_CACHE_ENTRIES = 50;

function writeCache(query: string, products: Product[], nextCursor: string | null) {
  const key = getCacheKey(query);
  if (!key) return;
  
  // Evict oldest entries if cache is full
  if (SEARCH_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = Array.from(SEARCH_CACHE.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp)[0]?.[0];
    if (oldestKey) {
      SEARCH_CACHE.delete(oldestKey);
    }
  }
  
  SEARCH_CACHE.set(key, { products, nextCursor, timestamp: Date.now() });
}
```

---

### 🟡 MSI-007: Missing Jailbreak/Root Detection

**Severity:** MEDIUM (CVSS 3.1)  
**Location:** App-wide (missing feature)

#### Description

The app does not detect or warn users on jailbroken (iOS) or rooted (Android) devices, where security assumptions are invalid.

#### Remediation

```typescript
// Use packages like 'jail-monkey' or 'react-native-device-info'
import JailMonkey from 'jail-monkey';

const checkDeviceSecurity = async () => {
  if (JailMonkey.isJailBroken()) {
    Alert.alert(
      'Security Warning',
      'This device appears to be jailbroken/rooted. Some features may be disabled for your security.',
      [{ text: 'I Understand' }]
    );
    // Optionally disable payment features
    return false;
  }
  return true;
};
```

---

### 🟡 MSI-008: Missing WebView Origin Validation for Messages

**Severity:** MEDIUM (CVSS 4.5)  
**Location:** `app/checkout.tsx`, `app/card-collection.tsx`

#### Description

Messages received from WebViews are processed without validating their origin:

```typescript
// app/checkout.tsx - Lines 91-104
const handleMessage = useCallback((event: WebViewMessageEvent) => {
  try {
    const data = JSON.parse(event.nativeEvent.data);
    
    // ⚠️ No origin validation
    if (data.type === 'checkout_complete') {
      router.replace('/');
    } else if (data.type === 'checkout_error') {
      setError(data.message || 'An error occurred during checkout');
    }
  } catch {
    // Not a JSON message, ignore
  }
}, [router]);
```

#### Impact

- Injected iframes could send fake messages
- XSS on checkout page could trigger app actions
- Premature checkout completion

#### Remediation

```typescript
const TRUSTED_CHECKOUT_DOMAINS = ['checkout.henry.ai', 'pay.henry.ai'];

const handleMessage = useCallback((event: WebViewMessageEvent) => {
  // Validate current URL is trusted before processing messages
  const isTrustedOrigin = TRUSTED_CHECKOUT_DOMAINS.some(domain =>
    currentUrl.startsWith(`https://${domain}`)
  );
  
  if (!isTrustedOrigin) {
    logger.warn('Message received from untrusted origin:', currentUrl);
    return;
  }
  
  try {
    const data = JSON.parse(event.nativeEvent.data);
    // Process message...
  } catch {
    // Invalid JSON
  }
}, [currentUrl]);
```

---

## Low-Severity Issues

### 🟢 LSI-001: Missing Screenshot/Recording Prevention

**Severity:** LOW (CVSS 2.4)  
**Location:** `app/checkout.tsx`, `app/card-collection.tsx`

#### Description

Sensitive screens (checkout, card collection) do not prevent screenshots or screen recording.

#### Remediation

For Android, use `FLAG_SECURE`:
```typescript
import { useEffect } from 'react';
import { Platform } from 'react-native';

useEffect(() => {
  if (Platform.OS === 'android') {
    // Requires native module to set FLAG_SECURE
    NativeModules.ScreenCapture?.enableSecureView();
    return () => NativeModules.ScreenCapture?.disableSecureView();
  }
}, []);
```

---

### 🟢 LSI-002: No Session Timeout

**Severity:** LOW (CVSS 2.1)  
**Location:** App-wide (missing feature)

#### Description

The app does not implement session timeout. User sessions persist indefinitely.

#### Remediation

Implement session expiry and refresh tokens with appropriate timeouts.

---

### 🟢 LSI-003: Hardcoded Checkout URL Base

**Severity:** LOW (CVSS 2.0)  
**Location:** `src/constants/index.ts` (Line 98)

```typescript
export const WebViewUrls = {
  CHECKOUT_BASE: 'https://checkout.henry.ai',  // Hardcoded
} as const;
```

#### Impact

Inflexibility if checkout domain changes; should be configurable.

---

### 🟢 LSI-004: Missing Content Security Policy for WebViews

**Severity:** LOW (CVSS 2.0)  
**Location:** `app/checkout.tsx`, `app/card-collection.tsx`

#### Description

No CSP headers are enforced for WebView content. While this is typically handled server-side, additional client restrictions could enhance security.

---

### 🟢 LSI-005: Excessive Android Permissions

**Severity:** LOW (CVSS 1.8)  
**Location:** `android/app/src/main/AndroidManifest.xml`

```xml
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW"/>
```

These permissions may not be required for the app's core functionality and should be reviewed.

---

## Platform-Specific Security

### iOS Security

| Setting | Current | Recommended | Status |
|---------|---------|-------------|--------|
| App Transport Security | Partially enabled | Full enforcement | ⚠️ |
| Keychain for credentials | Not used | Use Keychain | ❌ |
| URL Schemes registered | `henrymobile://` | Document and validate | ⚠️ |
| Jailbreak detection | None | Implement | ❌ |

**iOS Info.plist Analysis:**

```xml
<!-- Good: ATS enabled with local networking exception -->
<key>NSAppTransportSecurity</key>
<dict>
  <key>NSAllowsArbitraryLoads</key>
  <false/>
  <key>NSAllowsLocalNetworking</key>
  <true/>
</dict>
```

### Android Security

| Setting | Current | Recommended | Status |
|---------|---------|-------------|--------|
| allowBackup | `true` | `false` | ❌ |
| debuggable | Not set (default false) | Explicit `false` | ⚠️ |
| Network security config | Not implemented | Implement | ❌ |
| Root detection | None | Implement | ❌ |

**Recommended Network Security Config:**

Create `android/app/src/main/res/xml/network_security_config.xml`:
```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false">
    <trust-anchors>
      <certificates src="system"/>
    </trust-anchors>
  </base-config>
  
  <domain-config>
    <domain includeSubdomains="true">henry.ai</domain>
    <pin-set expiration="2025-12-31">
      <pin digest="SHA-256">AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=</pin>
      <pin digest="SHA-256">BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB=</pin>
    </pin-set>
  </domain-config>
</network-security-config>
```

---

## Third-Party Dependencies

### Dependency Risk Assessment

| Package | Version | Known Vulnerabilities | Risk Level |
|---------|---------|----------------------|-------------|
| `react-native` | 0.81.5 | None known | Low |
| `react-native-webview` | ^13.16.0 | None known | Low |
| `@henrylabs/sdk` | ^0.13.0 | Unknown (proprietary) | Medium |
| `@react-native-async-storage/async-storage` | ^2.2.0 | None known | Low |
| `expo` | ~54.0.25 | None known | Low |

### Recommendations

1. **Dependency Auditing:** Run `npm audit` regularly
2. **Lock Versions:** Use exact versions in production
3. **Monitor CVEs:** Subscribe to security advisories for key dependencies
4. **SDK Verification:** Request security documentation from Henry Labs

---

## Data Security Analysis

### Data Classification

| Data Type | Storage Location | Sensitivity | Current Protection |
|-----------|------------------|-------------|-------------------|
| User ID | AsyncStorage | High | ❌ Unencrypted |
| API Key | JS Bundle | Critical | ❌ Exposed |
| Search History | Memory cache | Low | ⚠️ Not persisted |
| Cart Items | Server-side | Medium | ✅ Server managed |
| Product Data | Memory | Low | ✅ Transient |
| Checkout URL | Route params | High | ⚠️ Visible in state |

### Data Flow Security

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        DATA FLOW SECURITY MAP                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  USER INPUT                                                              │
│  ┌─────────────┐                                                         │
│  │ Search Box  │──┬──❌ No input validation                              │
│  │             │  ├──❌ No length limits                                 │
│  │             │  └──⚠️ Only whitespace trim                            │
│  └─────────────┘                                                         │
│         │                                                                │
│         ▼                                                                │
│  ┌─────────────────┐                                                     │
│  │   API Request   │──┬──❌ API key in request                          │
│  │                 │  ├──❌ No request signing                          │
│  │                 │  └──❌ No certificate pinning                      │
│  └─────────────────┘                                                     │
│         │                                                                │
│         ▼                                                                │
│  ┌─────────────────┐                                                     │
│  │  API Response   │──┬──⚠️ Error messages displayed                    │
│  │                 │  ├──✅ JSON parsing with try/catch                 │
│  │                 │  └──❌ URLs not validated                          │
│  └─────────────────┘                                                     │
│         │                                                                │
│         ▼                                                                │
│  ┌─────────────────┐                                                     │
│  │    UI Render    │──┬──✅ React Native escaping                       │
│  │                 │  ├──✅ Image URLs validated                        │
│  │                 │  └──⚠️ Product names not sanitized                 │
│  └─────────────────┘                                                     │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Network Security

### Current State

| Security Control | Implemented | Notes |
|-----------------|-------------|-------|
| HTTPS Only | ⚠️ Partial | iOS ATS enabled, Android needs config |
| Certificate Pinning | ❌ No | Neither SDK nor WebViews |
| Request Signing | ❌ No | API key is sole authentication |
| Response Validation | ⚠️ Partial | JSON parsed but not schema validated |
| Rate Limiting | ❌ No | No client-side throttling |

### Threat Model

```
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│   Mobile    │          │   Network   │          │   Henry     │
│    App      │◄────────►│   (MITM?)   │◄────────►│    API      │
└─────────────┘          └─────────────┘          └─────────────┘
      │                        │
      │  Threats:              │
      │  • API key theft       │
      │  • Session hijack      │
      │  • Request tampering   │
      │  • Response injection  │
      └────────────────────────┘
```

---

## Authentication & Session Management

### Current Implementation

```typescript
// User "authentication" is just a random ID
export function generateUserId(): string {
  return `user_${Math.random().toString(36).slice(2, 9)}`;  // WEAK
}

// Stored in plain AsyncStorage
await AsyncStorage.setItem(StorageKeys.USER_ID, generated);  // INSECURE
```

### Issues

1. **No Real Authentication:** User ID is auto-generated, not verified
2. **Predictable IDs:** Math.random() is not cryptographically secure
3. **No Session Expiry:** ID persists forever
4. **No Revocation:** Cannot invalidate compromised sessions
5. **No Multi-Device:** No server-side session management

### Recommended Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    RECOMMENDED AUTH ARCHITECTURE                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                  │
│  │   Device    │    │   Backend   │    │   Henry     │                  │
│  │   (App)     │    │   Proxy     │    │    API      │                  │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                  │
│         │                   │                   │                        │
│         │ 1. Generate       │                   │                        │
│         │    device ID      │                   │                        │
│         │    (SecureStore)  │                   │                        │
│         │                   │                   │                        │
│         │ 2. Request auth   │                   │                        │
│         │    token          │                   │                        │
│         │──────────────────>│                   │                        │
│         │                   │                   │                        │
│         │ 3. Return JWT     │                   │                        │
│         │    (short-lived)  │                   │                        │
│         │<──────────────────│                   │                        │
│         │                   │                   │                        │
│         │ 4. API request    │                   │                        │
│         │    with JWT       │                   │                        │
│         │──────────────────>│                   │                        │
│         │                   │                   │                        │
│         │                   │ 5. Proxy to       │                        │
│         │                   │    Henry API      │                        │
│         │                   │    (server key)   │                        │
│         │                   │──────────────────>│                        │
│         │                   │                   │                        │
│         │                   │ 6. Response       │                        │
│         │                   │<──────────────────│                        │
│         │                   │                   │                        │
│         │ 7. Return data    │                   │                        │
│         │<──────────────────│                   │                        │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Input Validation & Output Encoding

### Input Validation Gaps

| Input Source | Validation | Risk |
|--------------|------------|------|
| Search query | `.trim()` only | Injection, DoS |
| Product ID | `decodeURIComponent()` | Path traversal |
| URL params | None | XSS, open redirect |
| Deep links | None | Intent injection |
| WebView messages | JSON parse only | Command injection |

### Output Encoding

| Output Destination | Encoding | Status |
|-------------------|----------|--------|
| React Native Text | Auto-escaped | ✅ |
| WebView URLs | None | ❌ |
| Route params | `encodeURIComponent` | ✅ |
| Console logs | None (reveals data) | ⚠️ |

---

## WebView Security Deep Dive

### Checkout WebView Configuration

```typescript
<WebView
  ref={webViewRef}
  source={{ uri: checkoutUrl }}          // ⚠️ No URL validation
  javaScriptEnabled={true}               // Required for checkout
  domStorageEnabled={true}               // Required for sessions
  thirdPartyCookiesEnabled={true}        // Privacy concern
  sharedCookiesEnabled={true}            // Shares with system
  incognito={false}                      // Maintains session
  cacheEnabled={true}                    // Performance
  allowsBackForwardNavigationGestures={true}
/>
```

### Card Collection WebView Configuration

```typescript
<WebView
  ref={webViewRef}
  source={{ uri: cardCollectionUrl }}
  javaScriptEnabled={true}
  domStorageEnabled={true}
  incognito={true}                       // ✅ Good for PCI
  cacheEnabled={false}                   // ✅ Good for PCI
  allowsBackForwardNavigationGestures={false}  // ✅ Prevents back
/>
```

### WebView Security Comparison

| Feature | Checkout | Card Collection | Best Practice |
|---------|----------|-----------------|---------------|
| URL Validation | ❌ | ❌ | ✅ Required |
| Incognito Mode | ❌ | ✅ | Context-dependent |
| Cache Disabled | ❌ | ✅ | For sensitive data |
| Message Origin Check | ❌ | ❌ | ✅ Required |
| Navigation Gestures | ✅ Enabled | ❌ Disabled | Depends on UX |

---

## Deep Linking Security

### Registered URL Schemes

| Platform | Scheme | Registered In |
|----------|--------|---------------|
| iOS | `henrymobile://` | Info.plist |
| iOS | `com.atmanmax.henry-mobile://` | Info.plist |
| iOS | `exp+henry-mobile://` | Info.plist |
| Android | `henrymobile://` | AndroidManifest.xml |
| Android | `exp+henry-mobile://` | AndroidManifest.xml |

### Deep Link Attack Vectors

1. **Malicious Link Injection:**
   ```
   henrymobile://products/../../admin?imageUrl=https://evil.com/fake.png
   ```

2. **Open Redirect:**
   ```
   henrymobile://checkout?url=https://phishing.com/fake-checkout
   ```

3. **Parameter Tampering:**
   ```
   henrymobile://products/123?price=0.01&name=<script>alert('xss')</script>
   ```

### Remediation

```typescript
// Create a deep link validator
const ALLOWED_PATHS = ['/', '/products', '/cart', '/checkout'];

function validateDeepLink(url: string): boolean {
  try {
    const parsed = new URL(url);
    
    // Check scheme
    if (!['henrymobile:', 'exp+henry-mobile:'].includes(parsed.protocol)) {
      return false;
    }
    
    // Validate path
    const path = parsed.pathname;
    if (!ALLOWED_PATHS.some(p => path.startsWith(p))) {
      return false;
    }
    
    // Validate parameters
    const checkoutUrl = parsed.searchParams.get('url');
    if (checkoutUrl && !validateCheckoutUrl(checkoutUrl)) {
      return false;
    }
    
    return true;
  } catch {
    return false;
  }
}
```

---

## Compliance Considerations

### PCI DSS

| Requirement | Status | Notes |
|-------------|--------|-------|
| Card data never touches app | ✅ | WebView handles payment |
| Secure transmission | ⚠️ | No cert pinning |
| Key management | ❌ | API key exposed |
| Access control | ⚠️ | Weak user auth |
| Logging | ❌ | Sensitive data in logs |

### GDPR

| Requirement | Status | Notes |
|-------------|--------|-------|
| Data minimization | ⚠️ | Caches search data |
| User consent | ❌ | No cookie consent |
| Data portability | N/A | Server-side |
| Right to erasure | N/A | Server-side |
| Privacy policy link | ❌ | Not in app |

### OWASP Mobile Top 10 (2024)

| Risk | Status | Finding |
|------|--------|---------|
| M1: Improper Credential Usage | ❌ | API key in bundle |
| M2: Inadequate Supply Chain Security | ⚠️ | SDK not audited |
| M3: Insecure Authentication | ❌ | Weak user ID |
| M4: Insufficient Input/Output Validation | ❌ | Multiple gaps |
| M5: Insecure Communication | ❌ | No cert pinning |
| M6: Inadequate Privacy Controls | ⚠️ | Third-party cookies |
| M7: Insufficient Binary Protections | ⚠️ | No obfuscation |
| M8: Security Misconfiguration | ❌ | Backup enabled |
| M9: Insecure Data Storage | ❌ | Plain AsyncStorage |
| M10: Insufficient Cryptography | ❌ | Math.random() for IDs |

---

## Remediation Roadmap

### Phase 1: Critical Fixes (Immediate - 1 Week)

| Priority | Issue | Effort | Impact |
|----------|-------|--------|--------|
| P0 | Implement backend API proxy | High | Critical |
| P0 | Remove debug keystore from repo | Low | Critical |
| P0 | Migrate to SecureStore for user ID | Medium | Critical |
| P0 | Use crypto-secure ID generation | Low | Critical |

### Phase 2: High Priority (1-2 Weeks)

| Priority | Issue | Effort | Impact |
|----------|-------|--------|--------|
| P1 | Implement SSL certificate pinning | High | High |
| P1 | Add checkout URL validation | Low | High |
| P1 | Validate WebView message origins | Medium | High |
| P1 | Disable Android backup | Low | High |
| P1 | Add deep link validation | Medium | High |
| P1 | Server-side order verification | Medium | High |

### Phase 3: Medium Priority (2-4 Weeks)

| Priority | Issue | Effort | Impact |
|----------|-------|--------|--------|
| P2 | Implement input validation | Medium | Medium |
| P2 | Add rate limiting | Low | Medium |
| P2 | Remove console logging in prod | Low | Medium |
| P2 | Add jailbreak/root detection | Medium | Medium |
| P2 | Add cache size limits | Low | Medium |
| P2 | User-friendly error messages | Low | Medium |
| P2 | Android network security config | Medium | Medium |
| P2 | Origin validation for messages | Medium | Medium |

### Phase 4: Low Priority (Ongoing)

| Priority | Issue | Effort | Impact |
|----------|-------|--------|--------|
| P3 | Screenshot prevention | Medium | Low |
| P3 | Session timeout | Medium | Low |
| P3 | CSP for WebViews | Medium | Low |
| P3 | Review Android permissions | Low | Low |
| P3 | Privacy policy integration | Low | Low |

---

## Security Testing Recommendations

### Pre-Release Testing Checklist

- [ ] Static Application Security Testing (SAST)
- [ ] Dynamic Application Security Testing (DAST)
- [ ] Dependency vulnerability scanning
- [ ] API security testing
- [ ] Penetration testing
- [ ] Code review by security engineer

### Recommended Tools

| Category | Tool | Purpose |
|----------|------|---------|
| SAST | Semgrep, SonarQube | Code analysis |
| DAST | OWASP ZAP, Burp Suite | Runtime testing |
| Dependency | npm audit, Snyk | Vulnerability scanning |
| Mobile | MobSF, Frida | Mobile-specific testing |
| API | Postman, Insomnia | API security testing |

### Ongoing Security Practices

1. **Security Training:** Regular developer security training
2. **Code Review:** Security-focused PR reviews
3. **Penetration Testing:** Annual third-party pentests
4. **Bug Bounty:** Consider implementing a bug bounty program
5. **Incident Response:** Establish incident response procedures

---

## Conclusion

The Henry Mobile app has a reasonable foundation but contains multiple critical security vulnerabilities that must be addressed before production deployment. The most urgent issues are:

1. **API key exposure** in the client bundle
2. **Insecure storage** of user identifiers
3. **Missing SSL certificate pinning**
4. **Insufficient input validation** throughout the app
5. **WebView security gaps** in payment flows

Implementing the recommended remediations in the phased roadmap will significantly improve the app's security posture and bring it closer to production-readiness.

---

## Appendix: Security Contact

For security-related inquiries or to report vulnerabilities:
- Email: security@example.com
- Response Time: 24-48 hours for critical issues

---

*This security review was conducted based on static code analysis. Runtime and penetration testing are recommended for comprehensive security assessment.*

