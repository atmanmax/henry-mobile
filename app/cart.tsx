/**
 * Cart Screen
 * Displays cart items with native UI, checkout triggers WebView
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { usePersistentUserId, useCartCount } from '../src/hooks';
import { getCartItems, removeFromCart, createCheckout } from '../src/services/henry';
import { Colors, BorderRadius, Spacing, FontSizes } from '../src/constants';
import { normalizePrice, formatPrice, getValidImageUrl } from '../src/utils';
import type { CartItem } from '../src/types';

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const userId = usePersistentUserId();
  const { setCartCountValue } = useCartCount(userId);

  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    if (!userId) return;

    setError(null);

    try {
      const response = await getCartItems(userId);

      if (!response.success) {
        throw new Error(response.message || response.error || 'Failed to load cart');
      }

      const products = response.data?.products ?? [];
      setItems(products);
      setCartCountValue(products.length);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load cart';
      setError(message);
      setItems([]);
    }
  }, [userId, setCartCountValue]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await fetchItems();
      setLoading(false);
    };

    if (userId) {
      load();
    }
  }, [userId, fetchItems]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchItems();
    setRefreshing(false);
  }, [fetchItems]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleCheckout = useCallback(async () => {
    if (!userId || items.length === 0) return;

    setCheckoutLoading(true);
    setError(null);

    try {
      const response = await createCheckout(userId);

      if (!response.success || !response.data?.checkout_url) {
        throw new Error(response.message || response.error || 'Failed to initiate checkout');
      }

      // Navigate to checkout WebView
      router.push({
        pathname: '/checkout',
        params: { url: response.data.checkout_url },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initiate checkout';
      setError(message);
    } finally {
      setCheckoutLoading(false);
    }
  }, [userId, items.length, router]);

  const handleRemoveItem = useCallback(
    async (productId: string) => {
      if (!userId) return;

      setRemovingId(productId);
      setError(null);

      try {
        const response = await removeFromCart(userId, productId);

        if (!response.success) {
          throw new Error(response.message || response.error || 'Failed to remove item');
        }

        setItems((prev) => prev.filter((item) => item.productId !== productId));
        setCartCountValue((prev) => Math.max(prev - 1, 0));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to remove item';
        setError(message);
      } finally {
        setRemovingId(null);
      }
    },
    [userId, setCartCountValue]
  );

  const subtotal = items.reduce(
    (sum, item) => sum + normalizePrice(item.price) * (item.quantity ?? 1),
    0
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <View style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.gray[900]} />
          </Pressable>
          <View style={styles.headerTitle}>
            <Text style={styles.headerTitleText}>Your Cart</Text>
            <Text style={styles.headerSubtitle}>{items.length} items</Text>
          </View>
          <Pressable onPress={handleRefresh} style={styles.refreshButton} disabled={refreshing}>
            {refreshing ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="refresh" size={22} color={Colors.primaryDark} />
            )}
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading cart...</Text>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons name="cart-outline" size={48} color={Colors.primaryDark} />
            </View>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptySubtitle}>Search for products to start adding items.</Text>
            <Pressable onPress={() => router.replace('/')} style={styles.shopButton}>
              <Text style={styles.shopButtonText}>Start Shopping</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={Colors.primary}
                />
              }
            >
              {/* Cart Items */}
              <View style={styles.itemsContainer}>
                {items.map((item) => (
                  <View key={`${item.productId}-${item.name}`} style={styles.itemCard}>
                    <View style={styles.itemImage}>
                      {item.productImageLink ? (
                        <Image
                          source={{ uri: getValidImageUrl(item.productImageLink) }}
                          style={styles.itemImageContent}
                          contentFit="contain"
                        />
                      ) : (
                        <View style={styles.itemImagePlaceholder}>
                          <Ionicons name="cube-outline" size={24} color={Colors.gray[400]} />
                        </View>
                      )}
                    </View>

                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName} numberOfLines={2}>
                        {item.name}
                      </Text>

                      {item.metadata && Object.keys(item.metadata).length > 0 && (
                        <View style={styles.metadataContainer}>
                          {Object.entries(item.metadata).map(([key, value]) => (
                            <View key={`${item.productId}-${key}`} style={styles.metadataBadge}>
                              <Text style={styles.metadataText}>
                                <Text style={styles.metadataKey}>{key}: </Text>
                                {value}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}

                      <View style={styles.itemPriceRow}>
                        <Text style={styles.itemPrice}>
                          {formatPrice(normalizePrice(item.price))}
                        </Text>
                        <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
                      </View>
                    </View>

                    <Pressable
                      onPress={() => handleRemoveItem(item.productId)}
                      disabled={removingId === item.productId}
                      style={[
                        styles.removeButton,
                        removingId === item.productId && styles.removeButtonDisabled,
                      ]}
                    >
                      {removingId === item.productId ? (
                        <ActivityIndicator size="small" color={Colors.red[600]} />
                      ) : (
                        <Ionicons name="trash-outline" size={20} color={Colors.red[600]} />
                      )}
                    </Pressable>
                  </View>
                ))}
              </View>

              {/* Error */}
              {error && (
                <View style={styles.errorContainer}>
                  <Ionicons name="warning" size={16} color={Colors.red[700]} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
            </ScrollView>

            {/* Checkout Footer */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
              <View style={styles.subtotalRow}>
                <Text style={styles.subtotalLabel}>Subtotal</Text>
                <Text style={styles.subtotalValue}>{formatPrice(subtotal)}</Text>
              </View>
              <Text style={styles.taxNote}>Taxes and shipping calculated during checkout.</Text>
              <Pressable
                onPress={handleCheckout}
                disabled={checkoutLoading || items.length === 0}
                style={[
                  styles.checkoutButton,
                  (checkoutLoading || items.length === 0) && styles.checkoutButtonDisabled,
                ]}
              >
                {checkoutLoading ? (
                  <View style={styles.checkoutButtonContent}>
                    <ActivityIndicator size="small" color={Colors.white} />
                    <Text style={styles.checkoutButtonText}>Preparing checkout...</Text>
                  </View>
                ) : (
                  <Text style={styles.checkoutButtonText}>Continue to Checkout</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
    gap: Spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
  },
  headerTitleText: {
    fontSize: FontSizes.xl,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  headerSubtitle: {
    fontSize: FontSizes.sm,
    color: Colors.gray[500],
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.gray[500],
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: FontSizes.xl,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSizes.md,
    color: Colors.gray[500],
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  shopButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.full,
  },
  shopButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  itemsContainer: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xxl,
    overflow: 'hidden',
  },
  itemCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
    gap: Spacing.md,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.gray[50],
    overflow: 'hidden',
  },
  itemImageContent: {
    width: '100%',
    height: '100%',
  },
  itemImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  itemName: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
    lineHeight: 22,
  },
  metadataContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  metadataBadge: {
    backgroundColor: Colors.gray[100],
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  metadataText: {
    fontSize: FontSizes.xs,
    color: Colors.gray[600],
  },
  metadataKey: {
    color: Colors.gray[400],
  },
  itemPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  itemPrice: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  itemQuantity: {
    fontSize: FontSizes.sm,
    color: Colors.gray[500],
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.red[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButtonDisabled: {
    opacity: 0.5,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: Colors.red[50],
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.red[200],
  },
  errorText: {
    flex: 1,
    fontSize: FontSizes.sm,
    color: Colors.red[700],
  },
  footer: {
    backgroundColor: Colors.white,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[100],
    gap: Spacing.md,
  },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtotalLabel: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  subtotalValue: {
    fontSize: FontSizes.xl,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  taxNote: {
    fontSize: FontSizes.sm,
    color: Colors.gray[500],
  },
  checkoutButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  checkoutButtonDisabled: {
    opacity: 0.5,
  },
  checkoutButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  checkoutButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.white,
  },
});

