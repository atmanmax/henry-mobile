/**
 * Product Details Screen
 * Native iOS screen for viewing product information
 */

import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ProductMedia,
  VariantSelector,
  QuantitySelector,
  StoreSelector,
  ActionButtons,
  RatingStars,
  PriceDisplay,
  CartButton,
} from '../../src/components';
import { usePersistentUserId, useCartCount } from '../../src/hooks';
import { useProductDetailsController } from '../../src/hooks/useProductDetailsController';
import { Colors, BorderRadius, Spacing, FontSizes } from '../../src/constants';
import { buildStoreKey } from '../../src/utils';

export default function ProductDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id: string;
    imageUrl?: string;
    name?: string;
    price?: string;
    productLink?: string;
  }>();

  const productId = decodeURIComponent(params.id || '');
  const urlImageUrl = params.imageUrl || '';
  const urlPrice = params.price ? parseFloat(params.price) : 0;
  const urlName = params.name || '';
  const urlProductLink = params.productLink || '';

  const userId = usePersistentUserId();
  const { cartCount, refreshCartCount } = useCartCount(userId);

  const urlDefaults = useMemo(
    () => ({
      imageUrl: urlImageUrl,
      price: urlPrice,
      name: urlName,
      productLink: urlProductLink,
    }),
    [urlImageUrl, urlPrice, urlName, urlProductLink]
  );

  const controller = useProductDetailsController({
    productId,
    urlDefaults,
    userId,
    refreshCartCount,
  });

  const {
    productDetails,
    loading,
    showMediaSkeleton,
    productName,
    productPrice,
    productImage,
    productLink,
    selectedStore,
    selectedStoreKey,
    setSelectedStoreKey,
    sortedVariants,
    selectedVariants,
    onVariantSelect,
    selectedThumbnailIndex,
    onThumbnailSelect,
    quantity,
    incrementQuantity,
    decrementQuantity,
    onAddToCart,
    buyNow,
    addingToCart,
    addedToCartSuccess,
    loadingCheckout,
    loadingMessage,
    errorMessage,
    checkoutUrl,
    clearCheckoutUrl,
  } = controller;

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleCartPress = useCallback(() => {
    router.push('/cart');
  }, [router]);

  const handleStoreChange = useCallback(
    (storeKey: string) => {
      setSelectedStoreKey(storeKey);
    },
    [setSelectedStoreKey]
  );

  // Navigate to checkout WebView when checkout URL is available
  React.useEffect(() => {
    if (checkoutUrl) {
      router.push({
        pathname: '/checkout',
        params: { url: checkoutUrl },
      });
      clearCheckoutUrl();
    }
  }, [checkoutUrl, router, clearCheckoutUrl]);

  const priceDisplay = selectedStore?.price || (productPrice ? `$${productPrice.toFixed(2)}` : 'Price unavailable');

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
            <Text style={styles.headerTitleText} numberOfLines={1}>
              {productName || 'Product Details'}
            </Text>
          </View>
          <CartButton count={cartCount} onPress={handleCartPress} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Product Media */}
          <ProductMedia
            productDetails={productDetails}
            productName={productName}
            fallbackImage={productImage}
            selectedThumbnailIndex={selectedThumbnailIndex}
            onThumbnailSelect={onThumbnailSelect}
            showSkeleton={showMediaSkeleton}
          />

          {/* Product Info */}
          <View style={styles.infoContainer}>
            {/* Store Selector */}
            {productDetails?.productResults?.stores && (
              <StoreSelector
                stores={productDetails.productResults.stores}
                selectedStoreKey={selectedStoreKey}
                onStoreSelect={handleStoreChange}
              />
            )}

            {/* Product Title */}
            {loading ? (
              <View style={styles.skeletonTitle} />
            ) : (
              <Text style={styles.title}>
                {productDetails?.productResults?.title || productName}
              </Text>
            )}

            {/* Rating */}
            {productDetails?.productResults?.reviews > 0 && (
              <RatingStars
                rating={productDetails.productResults.rating}
                reviewCount={productDetails.productResults.reviews}
                size="medium"
              />
            )}

            {/* Price */}
            {loading ? (
              <View style={styles.skeletonPrice} />
            ) : (
              <PriceDisplay
                price={priceDisplay}
                originalPrice={selectedStore?.originalPrice}
                discount={selectedStore?.discount}
                priceRange={productDetails?.productResults?.priceRange}
              />
            )}

            {/* Variants */}
            <VariantSelector
              variants={sortedVariants}
              selectedVariants={selectedVariants}
              onVariantSelect={onVariantSelect}
            />

            {/* Quantity */}
            <QuantitySelector
              quantity={quantity}
              onIncrement={incrementQuantity}
              onDecrement={decrementQuantity}
            />

            {/* Actions */}
            <ActionButtons
              canSubmit={Boolean(productDetails)}
              onAddToCart={onAddToCart}
              onBuyNow={buyNow}
              addingToCart={addingToCart}
              addedToCartSuccess={addedToCartSuccess}
              loadingCheckout={loadingCheckout}
              loadingMessage={loadingMessage}
              errorMessage={errorMessage}
            />

            {/* Description */}
            {productDetails?.productResults?.aboutTheProduct?.description && (
              <View style={styles.descriptionCard}>
                <Text style={styles.descriptionTitle}>Description</Text>
                <Text style={styles.descriptionText}>
                  {productDetails.productResults.aboutTheProduct.description}
                </Text>
                
                {productLink && (
                  <Pressable
                    style={styles.merchantLink}
                    onPress={() => {
                      // Open in external browser or WebView
                    }}
                  >
                    <Ionicons name="link" size={16} color={Colors.primaryDark} />
                    <Text style={styles.merchantLinkText}>
                      More details at {selectedStore?.name || 'merchant'}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        </ScrollView>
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
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  infoContainer: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xxl,
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  title: {
    fontSize: FontSizes.heading,
    fontWeight: '700',
    color: Colors.gray[900],
    lineHeight: 34,
  },
  skeletonTitle: {
    height: 32,
    backgroundColor: Colors.gray[200],
    borderRadius: BorderRadius.md,
    width: '80%',
  },
  skeletonPrice: {
    height: 40,
    backgroundColor: Colors.gray[200],
    borderRadius: BorderRadius.md,
    width: '50%',
  },
  descriptionCard: {
    backgroundColor: Colors.gray[50],
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  descriptionTitle: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  descriptionText: {
    fontSize: FontSizes.md,
    color: Colors.gray[700],
    lineHeight: 22,
  },
  merchantLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.white,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  merchantLinkText: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.gray[900],
  },
});

