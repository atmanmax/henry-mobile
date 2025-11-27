/**
 * Home Screen
 * Product search and discovery - Native iOS screen
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  HenryWordmark,
  SearchBar,
  Header,
  ProductGrid,
} from '../src/components';
import { usePersistentUserId, useCartCount, useProductSearch } from '../src/hooks';
import { Colors, Spacing, SEARCH_PLACEHOLDERS } from '../src/constants';
import type { Product } from '../src/types';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const userId = usePersistentUserId();
  const { cartCount } = useCartCount(userId);
  
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [currentQuery, setCurrentQuery] = useState('');
  
  const {
    searchQuery,
    setSearchQuery,
    products,
    heroView,
    loading,
    loadingMore,
    error,
    runSearch,
    loadMore,
    resetSearch,
  } = useProductSearch(currentQuery);

  // Rotate placeholder text
  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSearchSubmit = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      resetSearch();
      setCurrentQuery('');
      return;
    }
    setCurrentQuery(trimmed);
    runSearch(trimmed);
  }, [searchQuery, resetSearch, runSearch]);

  const handleProductSelect = useCallback(
    (product: Product) => {
      const params = new URLSearchParams();
      if (product.imageUrl) {
        params.set('imageUrl', product.imageUrl);
      }
      if (product.name) {
        params.set('name', product.name);
      }
      params.set('price', product.price.toString());
      if (product.productLink) {
        params.set('productLink', product.productLink);
      }
      const query = params.toString();
      router.push(`/products/${encodeURIComponent(product.id)}${query ? `?${query}` : ''}`);
    },
    [router]
  );

  const handleCartPress = useCallback(() => {
    router.push('/cart');
  }, [router]);

  // Hero View (Initial State)
  if (heroView) {
    return (
      <KeyboardAvoidingView
        style={styles.heroContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.heroHeader, { paddingTop: insets.top }]}>
          <View style={styles.heroHeaderContent}>
            <View style={styles.placeholder} />
            <Pressable onPress={handleCartPress} style={styles.heroCartButton}>
              <Text style={styles.heroCartText}>Cart</Text>
              {cartCount > 0 && (
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>{cartCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
        
        <View style={styles.heroContent}>
          <HenryWordmark height={48} />
          <View style={styles.heroSearchContainer}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmit={handleSearchSubmit}
              placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
              autoFocus={false}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Search Results View
  return (
    <View style={styles.container}>
      <View style={[styles.searchHeader, { paddingTop: insets.top }]}>
        <View style={styles.searchHeaderContent}>
          <Pressable onPress={() => router.replace('/')}>
            <HenryWordmark height={24} />
          </Pressable>
          <View style={styles.searchBarWrapper}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmit={handleSearchSubmit}
              placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
              variant="header"
            />
          </View>
          <Pressable onPress={handleCartPress} style={styles.cartButton}>
            <Text style={styles.cartText}>Cart</Text>
            {cartCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <ProductGrid
        products={products}
        loading={loading}
        loadingMore={loadingMore}
        onProductSelect={handleProductSelect}
        onEndReached={loadMore}
      />

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  heroContainer: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  heroHeader: {
    backgroundColor: Colors.white,
  },
  heroHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    height: 56,
  },
  placeholder: {
    flex: 1,
  },
  heroContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    marginTop: -80,
  },
  heroSearchContainer: {
    width: '100%',
    maxWidth: 500,
    marginTop: Spacing.lg,
  },
  heroCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  heroCartText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.gray[700],
  },
  heroBadge: {
    marginLeft: Spacing.sm,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  heroBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.white,
  },
  searchHeader: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  searchHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  searchBarWrapper: {
    flex: 1,
  },
  cartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  cartText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.gray[700],
  },
  badge: {
    marginLeft: Spacing.xs,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.white,
  },
  errorContainer: {
    position: 'absolute',
    bottom: Spacing.xxl,
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: Colors.red[50],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.red[200],
    padding: Spacing.md,
  },
  errorText: {
    fontSize: 14,
    color: Colors.red[700],
    textAlign: 'center',
  },
});
