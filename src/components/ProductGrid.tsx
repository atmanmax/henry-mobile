/**
 * ProductGrid Component
 * Displays products in a 2-column grid with loading states
 */

import React from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ProductCard, ProductCardSkeleton } from './ProductCard';
import { Colors, Spacing, FontSizes } from '../constants';
import type { Product } from '../types';

const SKELETON_COUNT = 6;
const skeletonData = Array.from({ length: SKELETON_COUNT }, (_, i) => ({ id: `skeleton-${i}` }));

interface ProductGridProps {
  products: Product[];
  loading: boolean;
  loadingMore?: boolean;
  onProductSelect: (product: Product) => void;
  onEndReached?: () => void;
  ListHeaderComponent?: React.ComponentType<any> | React.ReactElement | null;
}

export function ProductGrid({
  products,
  loading,
  loadingMore,
  onProductSelect,
  onEndReached,
  ListHeaderComponent,
}: ProductGridProps) {
  if (loading) {
    return (
      <View style={styles.container}>
        {ListHeaderComponent}
        <View style={styles.grid}>
          {skeletonData.map((item, index) => (
            <ProductCardSkeleton key={item.id} index={index} />
          ))}
        </View>
      </View>
    );
  }

  if (!products || products.length === 0) {
    return (
      <View style={styles.container}>
        {ListHeaderComponent}
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={64} color={Colors.gray[300]} />
          <Text style={styles.emptyTitle}>No products found</Text>
          <Text style={styles.emptySubtitle}>Try searching for something!</Text>
        </View>
      </View>
    );
  }

  const renderItem = ({ item }: { item: Product }) => (
    <ProductCard product={item} onPress={onProductSelect} />
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading more results...</Text>
      </View>
    );
  };

  return (
    <FlatList
      data={products}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={renderFooter}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl * 2,
  },
  emptyTitle: {
    fontSize: FontSizes.xl,
    fontWeight: '600',
    color: Colors.gray[900],
    marginTop: Spacing.lg,
  },
  emptySubtitle: {
    fontSize: FontSizes.md,
    color: Colors.gray[500],
    marginTop: Spacing.sm,
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: FontSizes.sm,
    color: Colors.gray[500],
  },
});

