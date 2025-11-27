# Henry Mobile - React Native iOS App Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Project Structure](#project-structure)
4. [Key Components](#key-components)
5. [Screens](#screens)
6. [State Management](#state-management)
7. [API Integration](#api-integration)
8. [Security Considerations](#security-considerations)
9. [Setup & Configuration](#setup--configuration)
10. [Code Walkthrough](#code-walkthrough)

---

## Overview

Henry Mobile is a React Native iOS application built with Expo that provides a native shopping experience. The app is a port of the Next.js `henry-quickstart-demo` web application, optimized for mobile with native UI components and secure WebView integration for high-security operations.

### Key Features

- **Native Product Discovery**: Search and browse products with native iOS UI
- **Native Product Details**: View product information, variants, and pricing natively
- **Secure Checkout**: WebView-based checkout for PCI compliance
- **Secure Card Collection**: WebView-based payment method entry for security
- **Persistent User Sessions**: User IDs stored securely in AsyncStorage

### Technology Stack

- **React Native 0.81.5** with Expo SDK 54
- **Expo Router** for file-based navigation
- **TypeScript** for type safety
- **@henrylabs/sdk** for Henry API integration
- **react-native-webview** for secure checkout/payment flows
- **@react-native-async-storage/async-storage** for persistence

---

## Architecture

The app follows a clean, modular architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                        App Layer                             │
│  ┌─────────────────────────────────────────────────────────┐│
│  │                    Expo Router                          ││
│  │         (File-based Navigation System)                  ││
│  └─────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────┤
│                      Screen Layer                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────────────┐ │
│  │  Home/   │ │ Product  │ │   Cart   │ │    WebViews     │ │
│  │  Search  │ │ Details  │ │          │ │ (Checkout/Card) │ │
│  └──────────┘ └──────────┘ └──────────┘ └─────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    Component Layer                           │
│  ┌────────────────────────────────────────────────────────┐ │
│  │ ProductGrid, ProductCard, SearchBar, Header, etc.      │ │
│  └────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                      Hooks Layer                             │
│  ┌────────────────────────────────────────────────────────┐ │
│  │ useProductSearch, useCartCount, usePersistentUserId    │ │
│  │ useProductDetailsController                             │ │
│  └────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    Services Layer                            │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Henry API Service                          │ │
│  │    (searchProducts, getProductDetails, etc.)           │ │
│  └────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    Foundation Layer                          │
│  ┌──────────────┐ ┌──────────────┐ ┌────────────────────┐  │
│  │    Types     │ │  Constants   │ │     Utilities      │  │
│  └──────────────┘ └──────────────┘ └────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Design Principles

1. **Native-First**: Product discovery and details use native iOS components for optimal performance
2. **Security-Focused**: Checkout and card collection use WebViews for PCI compliance
3. **Modular**: Components are reusable and independently testable
4. **Type-Safe**: Full TypeScript coverage with shared types
5. **DRY**: Shared utilities and hooks minimize code duplication

---

## Project Structure

```
henry-mobile/
├── app/                          # Expo Router screens
│   ├── _layout.tsx              # Root navigation layout
│   ├── index.tsx                # Home/Search screen
│   ├── cart.tsx                 # Cart screen
│   ├── checkout.tsx             # Checkout WebView
│   ├── card-collection.tsx      # Card collection WebView
│   └── products/
│       └── [id].tsx             # Product details screen
│
├── src/
│   ├── components/              # Reusable UI components
│   │   ├── index.ts             # Component exports
│   │   ├── HenryWordmark.tsx    # Logo component
│   │   ├── SearchBar.tsx        # Search input
│   │   ├── Header.tsx           # App header
│   │   ├── CartButton.tsx       # Cart badge button
│   │   ├── ProductCard.tsx      # Product grid card
│   │   ├── ProductGrid.tsx      # Product grid layout
│   │   ├── ProductMedia.tsx     # Image gallery
│   │   ├── VariantSelector.tsx  # Size/color picker
│   │   ├── QuantitySelector.tsx # Qty +/- control
│   │   ├── StoreSelector.tsx    # Merchant picker
│   │   ├── ActionButtons.tsx    # Add to cart/buy now
│   │   ├── RatingStars.tsx      # Star rating display
│   │   └── PriceDisplay.tsx     # Price with discount
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── index.ts             # Hook exports
│   │   ├── usePersistentUserId.ts
│   │   ├── useCartCount.ts
│   │   ├── useProductSearch.ts
│   │   └── useProductDetailsController.ts
│   │
│   ├── services/                # API services
│   │   └── henry.ts             # Henry SDK wrapper
│   │
│   ├── types/                   # TypeScript definitions
│   │   └── index.ts             # All type exports
│   │
│   ├── constants/               # App constants
│   │   └── index.ts             # Colors, spacing, etc.
│   │
│   └── utils/                   # Utility functions
│       └── index.ts             # Helper functions
│
├── assets/                      # Images and fonts
├── app.json                     # Expo configuration
├── package.json                 # Dependencies
└── tsconfig.json               # TypeScript config
```

---

## Key Components

### HenryWordmark

SVG logo component using `react-native-svg`:

```typescript
<HenryWordmark height={48} color={Colors.primary} />
```

### SearchBar

Full-featured search input with clear button:

```typescript
<SearchBar
  value={searchQuery}
  onChangeText={setSearchQuery}
  onSubmit={handleSearch}
  placeholder="Search products..."
  variant="header" // or "default"
/>
```

### ProductGrid

Responsive 2-column grid with skeleton loading:

```typescript
<ProductGrid
  products={products}
  loading={loading}
  loadingMore={loadingMore}
  onProductSelect={handleSelect}
  onEndReached={loadMore}
/>
```

### ProductCard

Individual product display with image, name, price:

```typescript
<ProductCard product={product} onPress={handlePress} />
```

### VariantSelector

Handles product variants (size, color, etc.):

```typescript
<VariantSelector
  variants={sortedVariants}
  selectedVariants={selectedVariants}
  onVariantSelect={(title, value) => selectVariant(title, value)}
/>
```

### ActionButtons

Add to cart and Buy Now with loading states:

```typescript
<ActionButtons
  canSubmit={Boolean(productDetails)}
  onAddToCart={handleAddToCart}
  onBuyNow={handleBuyNow}
  addingToCart={isAdding}
  addedToCartSuccess={added}
  loadingCheckout={checkingOut}
  errorMessage={error}
/>
```

---

## Screens

### Home Screen (`app/index.tsx`)

The main entry point with two modes:

1. **Hero View**: Initial state with centered logo and search bar
2. **Results View**: Product grid with header search bar

**Key Logic:**

```typescript
// Rotating placeholder text
useEffect(() => {
  const interval = setInterval(() => {
    setPlaceholderIndex((prev) => (prev + 1) % SEARCH_PLACEHOLDERS.length);
  }, 3000);
  return () => clearInterval(interval);
}, []);

// Product selection with URL params for skeleton loading
const handleProductSelect = useCallback((product: Product) => {
  const params = new URLSearchParams();
  params.set('imageUrl', product.imageUrl);
  params.set('name', product.name);
  params.set('price', product.price.toString());
  router.push(`/products/${encodeURIComponent(product.id)}?${params}`);
}, [router]);
```

### Product Details Screen (`app/products/[id].tsx`)

Native product detail view with:

- Image gallery with thumbnails
- Store/merchant selection
- Variant selection (size, color)
- Quantity selector
- Add to Cart / Buy Now buttons
- Product description

**Controller Pattern:**

```typescript
const controller = useProductDetailsController({
  productId,
  urlDefaults,
  userId,
  refreshCartCount,
});

// Destructure needed values
const {
  productDetails,
  selectedStore,
  sortedVariants,
  onVariantSelect,
  onAddToCart,
  buyNow,
  checkoutUrl,
} = controller;

// Navigate to checkout when URL is available
useEffect(() => {
  if (checkoutUrl) {
    router.push({ pathname: '/checkout', params: { url: checkoutUrl } });
    clearCheckoutUrl();
  }
}, [checkoutUrl]);
```

### Cart Screen (`app/cart.tsx`)

Native cart view with:

- Item list with images, metadata, prices
- Remove item functionality
- Subtotal calculation
- Checkout button → WebView

**Price Normalization:**

```typescript
// Handle prices that come as strings with currency symbols
const subtotal = items.reduce(
  (sum, item) => sum + normalizePrice(item.price) * (item.quantity ?? 1),
  0
);
```

### Checkout Screen (`app/checkout.tsx`)

**WebView for PCI-Compliant Checkout**

Security features:

- Gesture disabled to prevent accidental exit
- Navigation state monitoring for success detection
- Confirmation dialog before leaving
- Message passing for checkout events

```typescript
// Detect checkout completion
const handleNavigationStateChange = (navState: WebViewNavigation) => {
  const url = navState.url.toLowerCase();
  if (url.includes('/success') || url.includes('/order-confirmed')) {
    Alert.alert('Order Placed!', 'Your order has been placed successfully.');
  }
};
```

### Card Collection Screen (`app/card-collection.tsx`)

**WebView for Secure Payment Method Entry**

Enhanced security:

- Incognito mode (no data persistence)
- Cache disabled
- No back gesture
- 256-bit encryption indicator
- PCI DSS badge

---

## State Management

### User ID Persistence

```typescript
// src/hooks/usePersistentUserId.ts
export function usePersistentUserId(): string {
  const [userId, setUserId] = useState('');

  useEffect(() => {
    const initUserId = async () => {
      const existing = await AsyncStorage.getItem(StorageKeys.USER_ID);
      if (existing) {
        setUserId(existing);
        return;
      }
      const generated = generateUserId();
      await AsyncStorage.setItem(StorageKeys.USER_ID, generated);
      setUserId(generated);
    };
    initUserId();
  }, []);

  return userId;
}
```

### Cart Count

```typescript
// src/hooks/useCartCount.ts
export function useCartCount(userId: string) {
  const [cartCount, setCartCount] = useState(0);

  const refreshCartCount = useCallback(async () => {
    const response = await getCartItems(userId);
    if (response.success) {
      setCartCount(response.data?.products?.length ?? 0);
    }
  }, [userId]);

  // Optimistic update
  const setCartCountValue = useCallback((value: number | ((prev: number) => number)) => {
    setCartCount((prev) => (typeof value === 'function' ? value(prev) : value));
  }, []);

  return { cartCount, refreshCartCount, setCartCountValue };
}
```

### Product Search with Caching

```typescript
// src/hooks/useProductSearch.ts
const CACHE_TTL_MS = 1000 * 60 * 5; // 5 minutes
const SEARCH_CACHE = new Map<string, SearchCacheEntry>();

export function useProductSearch(initialQuery: string) {
  // Check cache before API call
  const cached = readCache(trimmed);
  if (cached) {
    applyProducts(cached.products);
    setNextCursor(cached.nextCursor);
    return;
  }

  // Fetch from API
  const response = await searchProducts(trimmedQuery, cursor);
  
  // Write to cache
  writeCache(trimmedQuery, updatedProducts, nextCursorValue);
}
```

### Product Details Controller

Complex state management extracted into a dedicated hook:

```typescript
// src/hooks/useProductDetailsController.ts
export function useProductDetailsController({
  productId,
  urlDefaults,
  userId,
  refreshCartCount,
}) {
  // Product state
  const [productDetails, setProductDetails] = useState<ProductDetails | null>(null);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [selectedStoreKey, setSelectedStoreKey] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  
  // Computed values
  const selectedStore = useMemo(() => {
    if (!selectedStoreKey) return stores[0];
    return stores.find(s => buildStoreKey(s) === selectedStoreKey);
  }, [selectedStoreKey, productDetails]);
  
  // Actions
  const handleVariantSelection = useCallback((title, value) => {
    setSelectedVariants(prev => ({ ...prev, [title]: value }));
    // Fetch updated product details if variant has ID
    if (variantProductId) {
      fetchProductDetails({ productIdOverride: variantProductId });
    }
  }, []);
  
  return { /* all state and actions */ };
}
```

---

## API Integration

### Henry SDK Wrapper

```typescript
// src/services/henry.ts
import HenrySDK from '@henrylabs/sdk';

const getHenryClient = () => {
  return new HenrySDK({
    apiKey: ApiConfig.HENRY_API_KEY,
    environment: ApiConfig.HENRY_ENV,
  });
};

// Product search
export async function searchProducts(query: string, cursor?: string) {
  const result = await client.products.search({ query, limit: 10, cursor });
  return result;
}

// Product details
export async function getProductDetails(productId: string) {
  const result = await client.products.retrieveDetails({ productId });
  return result;
}

// Cart operations
export async function addToCart(userId: string, request: AddToCartRequest) {
  const result = await client.cart.items.add({ ...request, 'x-user-id': userId });
  return result;
}

// Checkout
export async function createCheckout(userId: string) {
  const result = await client.cart.createCheckout({ 'x-user-id': userId, auth: true });
  return result; // Returns { checkout_url: string }
}
```

### API Response Types

```typescript
// Consistent response structure
interface SearchResponse {
  success?: boolean;
  data?: Product[];
  pagination?: { nextCursor?: string | null };
  error?: string;
}

interface CheckoutResponse {
  success?: boolean;
  data?: { checkout_url?: string };
  error?: string;
}
```

---

## Security Considerations

### Native vs WebView Decision Matrix

| Screen | Implementation | Reason |
|--------|---------------|--------|
| Search | Native | Performance, no sensitive data |
| Product Details | Native | Performance, no sensitive data |
| Cart | Native | Better UX, minimal sensitivity |
| Checkout | WebView | PCI compliance, payment data |
| Card Collection | WebView | PCI compliance, card details |

### WebView Security Measures

1. **Checkout Screen:**
   - `gestureEnabled: false` - Prevents accidental swipe-back
   - Confirmation dialog before exit
   - Success URL detection
   - Message passing for events

2. **Card Collection Screen:**
   - `incognito: true` - No data persistence
   - `cacheEnabled: false` - No card data caching
   - `allowsBackForwardNavigationGestures: false`
   - Enhanced security UI indicators

### Data Handling

- User IDs stored in AsyncStorage (not Keychain for demo purposes)
- No card data stored locally
- API keys in environment variables
- HTTPS enforced for all API calls

---

## Setup & Configuration

### Prerequisites

- Node.js >= 20.19.4 (recommended)
- Xcode 15+ for iOS development
- Expo CLI

### Installation

```bash
cd henry-mobile
npm install
```

### Environment Configuration

Create a `.env` file:

```bash
EXPO_PUBLIC_HENRY_API_KEY=your_api_key_here
EXPO_PUBLIC_HENRY_ENV=sandbox
```

### Running the App

```bash
# Start Expo dev server
npx expo start

# Run on iOS simulator
npx expo run:ios

# Run on device
npx expo run:ios --device
```

### Building for Production

```bash
# Create production build
npx expo build:ios

# Or use EAS Build
npx eas build --platform ios
```

---

## Code Walkthrough

### Flow 1: Product Search

```
User types query → SearchBar.onSubmit
  → useProductSearch.runSearch(query)
    → Check cache → Miss
    → searchProducts(query) // API call
    → writeCache(query, products)
    → setProducts(products)
  → ProductGrid renders products
```

### Flow 2: Add to Cart

```
User taps "Add to Cart" → ActionButtons.onAddToCart
  → useProductDetailsController.handleAddToCart()
    → getVariantMetadata()
    → addToCart(userId, { productId, name, price, quantity, metadata })
    → setAddedToCartSuccess(true)
    → refreshCartCount()
    → setTimeout → setAddedToCartSuccess(false)
```

### Flow 3: Checkout

```
User taps "Buy Now" → ActionButtons.onBuyNow
  → useProductDetailsController.buyNow()
    → addCurrentSelectionToCart({ silent: true })
    → createCheckout(userId)
    → setCheckoutUrl(response.data.checkout_url)
  
React.useEffect detects checkoutUrl change
  → router.push('/checkout', { url: checkoutUrl })
  → clearCheckoutUrl()

CheckoutScreen loads WebView
  → onNavigationStateChange monitors URL
  → Detects '/success' → Alert → router.replace('/')
```

### Flow 4: Variant Selection

```
User taps size "M" → VariantSelector.onPress
  → onVariantSelect('Size', 'M')
    → setSelectedVariants({ Size: 'M' })
    → Find variant.items.find(i => i.name === 'M')?.id
    → If ID exists → fetchProductDetails({ productIdOverride: id })
      → Preserve current selections
      → Merge new details with previous selections
```

---

## Comparison with Next.js Implementation

| Feature | Next.js | React Native |
|---------|---------|--------------|
| Routing | App Router (file-based) | Expo Router (file-based) |
| Styling | Tailwind CSS | StyleSheet + Constants |
| Images | next/image | expo-image |
| API Routes | /api/* handlers | Direct SDK calls |
| State | React hooks + URL params | React hooks + AsyncStorage |
| Checkout | Server redirect | WebView |

### Key Differences

1. **API Access**: Next.js uses API routes as proxy; React Native calls SDK directly
2. **URL State**: Next.js uses searchParams; React Native uses route params
3. **Checkout**: Next.js redirects to URL; React Native opens WebView
4. **Persistence**: Next.js uses localStorage; React Native uses AsyncStorage

---

## Future Enhancements

1. **Animations**: Add Reanimated transitions for smoother UX
2. **Offline Support**: Cache products for offline browsing
3. **Push Notifications**: Order updates and promotions
4. **Biometric Auth**: Face ID/Touch ID for checkout
5. **Apple Pay**: Native payment method integration
6. **Analytics**: Track user behavior and conversion

---

## Troubleshooting

### Common Issues

1. **WebView not loading**: Check network permissions in Info.plist
2. **API errors**: Verify HENRY_API_KEY in environment
3. **Navigation issues**: Clear Expo cache with `npx expo start --clear`
4. **TypeScript errors**: Run `npx tsc --noEmit` to check types

### Debug Mode

Enable verbose logging:

```typescript
// In src/services/henry.ts
console.log('API Request:', { endpoint, params });
console.log('API Response:', result);
```

---

## License

This project is for demonstration purposes. See Henry Labs documentation for API usage terms.

