# Security Vulnerability Comparison: Next.js vs Mobile Implementation

This document analyzes how the critical and high-severity security vulnerabilities identified in the `henry-mobile` app are addressed (or not) in the `henry-quickstart-demo` Next.js implementation, and provides recommendations for the mobile implementation.

---

## Executive Summary

| Vulnerability                    | Next.js Status         | Mobile Status | Mobile Remediation Effort |
| -------------------------------- | ---------------------- | ------------- | ------------------------- |
| 🔴 API Key Exposure              | ✅ **SOLVED**          | ❌ Vulnerable | High                      |
| 🔴 Insecure User ID Storage      | ⚠️ Partially Solved    | ❌ Vulnerable | Medium                    |
| 🔴 Debug Keystore in Repo        | N/A (Web)              | ❌ Vulnerable | Low                       |
| 🟠 Missing SSL Pinning           | N/A (Browser handles)  | ❌ Vulnerable | High                      |
| 🟠 WebView JS Injection          | N/A (No WebView)       | ❌ Vulnerable | Medium                    |
| 🟠 Checkout URL Validation       | ⚠️ Same Risk           | ❌ Vulnerable | Low                       |
| 🟠 Deep Link Injection           | N/A (Web routing)      | ❌ Vulnerable | Medium                    |
| 🟠 URL Pattern Success Detection | N/A (Browser redirect) | ❌ Vulnerable | Medium                    |
| 🟠 Android Backup Enabled        | N/A (Web)              | ❌ Vulnerable | Low                       |

---

## Critical Vulnerabilities

### 🔴 CVE-2024-HENRY-001: API Key Exposure

#### How Next.js Solves This

The Next.js implementation **completely solves** this vulnerability by using server-side API routes to proxy all Henry API calls. The API key **never** reaches the client.

**Next.js Architecture:**

```
┌─────────────────┐     ┌─────────────────────┐     ┌─────────────────┐
│     Browser     │────►│   Next.js Server    │────►│   Henry API     │
│   (Client)      │     │   API Routes        │     │                 │
│                 │     │                     │     │                 │
│  No API key!    │     │  HENRY_API_KEY      │     │                 │
│                 │     │  (server-only env)  │     │                 │
└─────────────────┘     └─────────────────────┘     └─────────────────┘
```

**Key Files in Next.js:**

```typescript
// lib/henry.ts - Server-side only
const apiKey = process.env.HENRY_API_KEY; // No NEXT_PUBLIC_ prefix = server-only
if (!apiKey) {
  throw new Error(
    "Henry SDK: missing API key. Set HENRY_API_KEY in your environment."
  );
}

export const henry = new HenrySDK({ apiKey });
```

```typescript
// app/api/henry/products/search/route.ts - API Route (server-side)
import { henry } from "@/lib/henry";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const result = await henry.products.search(body); // Henry SDK called server-side
  return NextResponse.json(result);
}
```

```typescript
// Client-side code calls internal API route, not Henry directly
const response = await fetch("/api/henry/products/search", {
  method: "POST",
  body: JSON.stringify({ query }),
});
```

#### How Mobile Should Solve This

The mobile app **cannot** run server-side code, so it needs a **backend proxy service**.

**Option 1: Dedicated Backend Service**

Create a lightweight backend (Node.js, Python, Go, etc.) that:

1. Authenticates mobile clients
2. Proxies requests to Henry API
3. Keeps the Henry API key server-side

```typescript
// Mobile app calls your backend
const searchProducts = async (query: string) => {
  const response = await fetch(
    "https://your-backend.com/api/v1/products/search",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${userSessionToken}`, // Your auth
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    }
  );
  return response.json();
};
```

**Option 2: Use the Next.js App as Backend**

If the Next.js app is deployed, the mobile app can call its API routes directly:

```typescript
// src/services/henry.ts - Modified for mobile
const API_BASE_URL = "https://your-nextjs-app.com";

export async function searchProducts(query: string): Promise<SearchResponse> {
  const response = await fetch(`${API_BASE_URL}/api/henry/products/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  return response.json();
}
```

**Option 3: Firebase/Supabase Edge Functions**

Use serverless functions to proxy requests:

```typescript
// Supabase Edge Function example
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {
  const HENRY_API_KEY = Deno.env.get("HENRY_API_KEY");
  const body = await req.json();

  const henryResponse = await fetch("https://api.henry.ai/v1/products/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${HENRY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return new Response(await henryResponse.text(), {
    headers: { "Content-Type": "application/json" },
  });
});
```

**Implementation Steps for Mobile:**

1. **Remove direct SDK usage** from mobile app
2. **Set up backend proxy** (any of the 3 options above)
3. **Update mobile service layer** to call your backend instead of Henry SDK
4. **Add client authentication** to your backend (JWT, API key for your app, etc.)
5. **Rotate the Henry API key** after deployment

---

### 🔴 CVE-2024-HENRY-002: Insecure User ID Storage

#### How Next.js Handles This

The Next.js implementation has the **same vulnerability** - it uses `localStorage` and `Math.random()`:

```typescript
// Next.js: lib/usePersistentUserId.ts
const generated = `user_${Math.random().toString(36).slice(2, 9)}`;
window.localStorage.setItem(STORAGE_KEY, generated);
```

```typescript
// Mobile: src/hooks/usePersistentUserId.ts - Same pattern
const generated = generateUserId(); // uses Math.random()
await AsyncStorage.setItem(StorageKeys.USER_ID, generated);
```

**Why it's "less bad" in Next.js:**

- Browser localStorage has same-origin protection
- HTTPS prevents interception
- Not easily extractable without browser access

**Why it's worse in mobile:**

- AsyncStorage is unencrypted file storage
- Accessible on rooted/jailbroken devices
- Can be extracted via ADB backup on Android

#### How Mobile Should Solve This

**Step 1: Use Secure Storage**

```typescript
// src/hooks/usePersistentUserId.ts - Secure version
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";

const STORAGE_KEY = "henry-user-id";

async function generateSecureUserId(): Promise<string> {
  // Use cryptographically secure random bytes
  const randomBytes = await Crypto.getRandomBytesAsync(16);
  const hexString = Array.from(new Uint8Array(randomBytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `user_${hexString}`;
}

export function usePersistentUserId(): string {
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    const initUserId = async () => {
      try {
        // Use SecureStore instead of AsyncStorage
        const existing = await SecureStore.getItemAsync(STORAGE_KEY);
        if (existing) {
          setUserId(existing);
          return;
        }

        const generated = await generateSecureUserId();
        await SecureStore.setItemAsync(STORAGE_KEY, generated, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED,
        });
        setUserId(generated);
      } catch (error) {
        console.error("Error initializing user ID:", error);
        // Fallback to secure generation without persistence
        const fallback = await generateSecureUserId();
        setUserId(fallback);
      }
    };

    initUserId();
  }, []);

  return userId;
}
```

**Step 2: Add to package.json**

```json
{
  "dependencies": {
    "expo-secure-store": "~13.0.2",
    "expo-crypto": "~13.0.2"
  }
}
```

**Step 3: Handle Migration**

```typescript
// Migrate existing users from AsyncStorage to SecureStore
async function migrateUserId() {
  const existingInsecure = await AsyncStorage.getItem("henry-user-id");
  if (existingInsecure) {
    await SecureStore.setItemAsync(STORAGE_KEY, existingInsecure, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED,
    });
    await AsyncStorage.removeItem("henry-user-id");
  }
}
```

---

### 🔴 CVE-2024-HENRY-003: Debug Keystore in Repository

#### Next.js Context

Not applicable - web apps don't have keystores.

#### Mobile Solution

```bash
# 1. Remove from git history
git filter-branch --force --index-filter \
  'git rm --cached --ignore-unmatch android/app/debug.keystore' \
  --prune-empty --tag-name-filter cat -- --all

# 2. Add to .gitignore
echo "*.keystore" >> .gitignore
echo "*.jks" >> .gitignore

# 3. Force push (coordinate with team)
git push origin --force --all

# 4. Generate new keystore locally (each developer)
keytool -genkey -v -keystore debug.keystore -alias androiddebugkey \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass android -keypass android
```

---

## High-Severity Vulnerabilities

### 🟠 HSI-001: Missing SSL/TLS Certificate Pinning

#### How Next.js Handles This

Not applicable - browsers handle certificate validation automatically with their trusted CA store.

#### Mobile Solution

**Option 1: Native Certificate Pinning (Recommended)**

For React Native, use `react-native-ssl-pinning` or implement native modules.

```typescript
// Install: npm install react-native-ssl-pinning

import { fetch as sslFetch } from "react-native-ssl-pinning";

export async function secureApiCall(endpoint: string, options: RequestInit) {
  return sslFetch(endpoint, {
    ...options,
    sslPinning: {
      certs: ["henry-api-cert"], // Certificate files in assets
    },
  });
}
```

**Option 2: Android Network Security Config**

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
    <domain includeSubdomains="true">api.henry.ai</domain>
    <domain includeSubdomains="true">checkout.henry.ai</domain>
    <pin-set expiration="2025-12-31">
      <!-- Get actual pins from the server certificates -->
      <pin digest="SHA-256">base64EncodedSHA256PinHere=</pin>
      <pin digest="SHA-256">backupPinHere=</pin>
    </pin-set>
  </domain-config>
</network-security-config>
```

Reference in `AndroidManifest.xml`:

```xml
<application
  android:networkSecurityConfig="@xml/network_security_config"
  ...>
```

**Note:** If using a backend proxy (recommended), pin to YOUR backend's certificate instead.

---

### 🟠 HSI-002: WebView JavaScript Injection Vulnerability

#### How Next.js Handles This

The Next.js app **doesn't use WebViews** - checkout redirects via `window.location.href`:

```typescript
// Next.js: app/cart/page.tsx
window.location.href = data.data.checkout_url; // Full page redirect
```

This is more secure because:

- Browser's security sandbox handles the checkout page
- No injected JavaScript communicating back
- Normal browser security model applies

#### Mobile Solution

**Option 1: Use External Browser (Most Secure)**

```typescript
import * as WebBrowser from "expo-web-browser";

const handleCheckout = async () => {
  const response = await createCheckout(userId);
  if (response.success && response.data?.checkout_url) {
    // Open in external browser instead of WebView
    await WebBrowser.openBrowserAsync(response.data.checkout_url);
  }
};
```

**Option 2: Secure WebView with Origin Validation**

If WebView is required, implement strict security:

```typescript
// app/checkout.tsx - Secure version
const TRUSTED_CHECKOUT_ORIGINS = [
  "https://checkout.henry.ai",
  "https://pay.henry.ai",
];

// Validate URL before loading
const isValidCheckoutUrl = useCallback((url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return (
      TRUSTED_CHECKOUT_ORIGINS.some((origin) => url.startsWith(origin)) &&
      urlObj.protocol === "https:"
    );
  } catch {
    return false;
  }
}, []);

// Don't load invalid URLs
if (!checkoutUrl || !isValidCheckoutUrl(checkoutUrl)) {
  return <InvalidCheckoutError />;
}

// Secure injected JavaScript
const secureInjectedJS = `
  (function() {
    const TRUSTED_ORIGINS = ${JSON.stringify(TRUSTED_CHECKOUT_ORIGINS)};
    
    window.addEventListener('message', function(event) {
      // Validate origin
      if (!TRUSTED_ORIGINS.includes(event.origin)) {
        return;
      }
      
      // Validate message type
      const allowedTypes = ['checkout_complete', 'checkout_error', 'page_loaded'];
      if (typeof event.data === 'object' && 
          event.data.type && 
          allowedTypes.includes(event.data.type)) {
        window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
      }
    });
    
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'page_loaded' }));
  })();
  true;
`;

// Use secure JS in WebView
<WebView
  source={{ uri: checkoutUrl }}
  onNavigationStateChange={(navState) => {
    // Block navigation to untrusted domains
    if (!isValidCheckoutUrl(navState.url)) {
      webViewRef.current?.stopLoading();
      setError("Navigation blocked to untrusted domain");
    }
  }}
  injectedJavaScript={secureInjectedJS}
  // ... other props
/>;
```

---

### 🟠 HSI-003: Checkout URL Validation Missing

#### How Next.js Handles This

The Next.js implementation has the **same vulnerability** - it redirects to whatever URL the API returns:

```typescript
// Next.js - same risk
window.location.href = data.data.checkout_url; // No validation
```

However, this is slightly less risky because:

- Browser shows the URL in address bar (user can see phishing)
- Browser security features (Safe Browsing) may warn

#### Mobile Solution

**Implement URL Validation:**

```typescript
// src/utils/security.ts
const ALLOWED_CHECKOUT_DOMAINS = [
  "checkout.henry.ai",
  "pay.henry.ai",
  "secure.henrylabs.com",
];

export function validateCheckoutUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);

    // Must be HTTPS
    if (urlObj.protocol !== "https:") {
      return false;
    }

    // Must be allowed domain
    const isAllowedDomain = ALLOWED_CHECKOUT_DOMAINS.some(
      (domain) =>
        urlObj.hostname === domain || urlObj.hostname.endsWith("." + domain)
    );

    return isAllowedDomain;
  } catch {
    return false;
  }
}
```

**Apply in Cart Screen:**

```typescript
// app/cart.tsx
import { validateCheckoutUrl } from "../src/utils/security";

const handleCheckout = async () => {
  const response = await createCheckout(userId);

  if (!response.success || !response.data?.checkout_url) {
    setError("Failed to initiate checkout");
    return;
  }

  // Validate URL before navigation
  if (!validateCheckoutUrl(response.data.checkout_url)) {
    setError("Invalid checkout URL received");
    // Log security event
    console.warn("Blocked invalid checkout URL:", response.data.checkout_url);
    return;
  }

  router.push({
    pathname: "/checkout",
    params: { url: response.data.checkout_url },
  });
};
```

---

### 🟠 HSI-004: Deep Link Parameter Injection

#### How Next.js Handles This

Next.js uses URL-based routing with server-side rendering, which provides some implicit validation through the routing system. However, it has similar risks with URL parameters:

```typescript
// Next.js: app/products/[id]/page.tsx
const urlImageUrl = searchParams.get("imageUrl") || ""; // Still vulnerable
const urlPrice = searchParams.get("price");
const urlName = searchParams.get("name") || "";
```

#### Mobile Solution

**Create Validation Utilities:**

```typescript
// src/utils/validation.ts
export function validateProductId(id: string): string | null {
  if (!id || typeof id !== "string") return null;

  // Only allow alphanumeric, underscores, hyphens
  const sanitized = id.replace(/[^a-zA-Z0-9_-]/g, "");

  // Reasonable length limits
  if (sanitized.length < 1 || sanitized.length > 100) {
    return null;
  }

  return sanitized;
}

export function validateImageUrl(url: string): string | null {
  if (!url) return null;

  try {
    const urlObj = new URL(url);

    // Only allow HTTPS
    if (urlObj.protocol !== "https:") {
      return null;
    }

    // Optionally: whitelist known CDN domains
    const allowedDomains = [
      "images.henry.ai",
      "cdn.henry.ai",
      "shopping.henrylabs.com",
      // Add known image CDNs
    ];

    // For now, allow any HTTPS URL for images
    return url;
  } catch {
    return null;
  }
}

export function sanitizeProductName(name: string): string {
  if (!name) return "";

  // Remove HTML tags and limit length
  return name
    .replace(/<[^>]*>/g, "")
    .replace(/[<>"']/g, "")
    .trim()
    .slice(0, 200);
}

export function validatePrice(priceStr: string): number {
  const parsed = parseFloat(priceStr);
  if (isNaN(parsed) || parsed < 0 || parsed > 1000000) {
    return 0;
  }
  return parsed;
}
```

**Apply in Product Details Screen:**

```typescript
// app/products/[id].tsx
import {
  validateProductId,
  validateImageUrl,
  sanitizeProductName,
  validatePrice
} from '../../src/utils/validation';

const params = useLocalSearchParams<{ ... }>();

const productId = validateProductId(decodeURIComponent(params.id || ''));
const urlImageUrl = validateImageUrl(params.imageUrl || '') || '';
const urlPrice = validatePrice(params.price || '0');
const urlName = sanitizeProductName(params.name || '');

// Reject invalid product IDs
if (!productId) {
  return <InvalidProductError />;
}
```

---

### 🟠 HSI-005: URL Pattern-Based Success Detection

#### How Next.js Handles This

Next.js doesn't have this issue because it uses full page redirects. The user sees the actual checkout page in their browser.

```typescript
// Next.js - browser handles the success page
window.location.href = data.data.checkout_url;
// User sees the success page in browser, no pattern matching needed
```

#### Mobile Solution

**Implement Server-Side Verification:**

```typescript
// src/services/henry.ts - Add order verification
export async function verifyOrderStatus(
  orderId: string,
  userId: string
): Promise<{ success: boolean; status?: string; data?: any }> {
  // This would require a new API endpoint
  // For now, combine with checkout URL validation
  try {
    const response = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
      headers: {
        "x-user-id": userId,
      },
    });
    return response.json();
  } catch {
    return { success: false };
  }
}
```

**Update Checkout Screen:**

```typescript
// app/checkout.tsx
const handleNavigationStateChange = useCallback(
  async (navState: WebViewNavigation) => {
    const url = navState.url.toLowerCase();

    // Check for success patterns
    if (url.includes("/success") || url.includes("order_complete=true")) {
      // Extract order ID
      const orderIdMatch = url.match(/order[_-]?id=([a-zA-Z0-9]+)/i);

      if (orderIdMatch) {
        // Verify with backend before celebrating
        setLoading(true);
        const verification = await verifyOrderStatus(orderIdMatch[1], userId);

        if (verification.success && verification.status === "completed") {
          Alert.alert(
            "Order Confirmed!",
            "Your order has been verified and is being processed.",
            [{ text: "Continue Shopping", onPress: () => router.replace("/") }]
          );
        } else {
          // Don't show success - verification failed
          setError("Please complete the payment to finalize your order.");
        }
        setLoading(false);
      } else {
        // No order ID found - wait for proper completion signal
        // Or use postMessage from checkout page
      }
    }
  },
  [userId, router]
);
```

---

### 🟠 HSI-006: Android Backup Enabled

#### How Next.js Handles This

Not applicable - web apps don't have Android manifests.

#### Mobile Solution

**Update AndroidManifest.xml:**

```xml
<!-- android/app/src/main/AndroidManifest.xml -->
<application
  android:name=".MainApplication"
  android:allowBackup="false"
  android:fullBackupContent="false"
  ...>
```

For more granular control with Android 12+, create `res/xml/backup_rules.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
  <exclude domain="sharedpref" path="."/>
  <exclude domain="database" path="."/>
  <exclude domain="file" path="."/>
</full-backup-content>
```

---

## Summary: Mobile Implementation Action Items

### Immediate (Week 1)

| Task                               | Effort | Files to Modify                    |
| ---------------------------------- | ------ | ---------------------------------- |
| Set up backend proxy for API calls | High   | New backend service or use Next.js |
| Remove Henry SDK direct usage      | Medium | `src/services/henry.ts`            |
| Remove debug.keystore from repo    | Low    | `.gitignore`, git history          |
| Disable Android backup             | Low    | `AndroidManifest.xml`              |

### Short-term (Week 2-3)

| Task                                 | Effort | Files to Modify                          |
| ------------------------------------ | ------ | ---------------------------------------- |
| Migrate to SecureStore               | Medium | `src/hooks/usePersistentUserId.ts`       |
| Use cryptographic user ID generation | Low    | `src/utils/index.ts`                     |
| Add checkout URL validation          | Low    | `app/checkout.tsx`, `app/cart.tsx`       |
| Add deep link parameter validation   | Medium | `app/products/[id].tsx`, `app/index.tsx` |

### Medium-term (Week 4+)

| Task                                   | Effort | Files to Modify                               |
| -------------------------------------- | ------ | --------------------------------------------- |
| Implement SSL certificate pinning      | High   | Native modules, `src/services/`               |
| Secure WebView message handling        | Medium | `app/checkout.tsx`, `app/card-collection.tsx` |
| Add server-side order verification     | Medium | Backend + `app/checkout.tsx`                  |
| Consider external browser for checkout | Medium | `app/cart.tsx`, remove `app/checkout.tsx`     |

---

## Architecture Recommendation

The most secure approach for mobile is to mirror the Next.js architecture:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         RECOMMENDED MOBILE ARCHITECTURE                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────┐                                                         │
│  │   Mobile App    │                                                         │
│  │                 │                                                         │
│  │  • NO API KEY   │                                                         │
│  │  • SecureStore  │                                                         │
│  │  • Cert Pinning │                                                         │
│  └────────┬────────┘                                                         │
│           │                                                                  │
│           │ HTTPS (pinned)                                                   │
│           │ + User Auth Token                                                │
│           ▼                                                                  │
│  ┌─────────────────┐                                                         │
│  │  Your Backend   │   ◄── Can reuse Next.js API routes!                    │
│  │  (API Proxy)    │                                                         │
│  │                 │                                                         │
│  │  • Auth users   │                                                         │
│  │  • Rate limit   │                                                         │
│  │  • Log requests │                                                         │
│  └────────┬────────┘                                                         │
│           │                                                                  │
│           │ Server-side request                                              │
│           │ + HENRY_API_KEY                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                         │
│  │   Henry API     │                                                         │
│  └─────────────────┘                                                         │
│                                                                              │
│  For Checkout:                                                               │
│  ─────────────                                                               │
│  Option A: Open checkout URL in system browser (recommended)                 │
│  Option B: Use WebView with strict origin validation                         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

This architecture:

1. ✅ Keeps API key server-side only
2. ✅ Allows you to add your own authentication
3. ✅ Enables rate limiting and abuse prevention
4. ✅ Provides a single point for security logging
5. ✅ Reduces mobile app attack surface
