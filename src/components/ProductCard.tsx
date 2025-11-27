/**
 * ProductCard Component
 * Displays a product in the grid with image, name, price
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';
import type { Product } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_GAP = Spacing.md;
const CARD_WIDTH = (SCREEN_WIDTH - Spacing.lg * 2 - CARD_GAP) / 2;

interface ProductCardProps {
  product: Product;
  onPress: (product: Product) => void;
}

export function ProductCard({ product, onPress }: ProductCardProps) {
  const handlePress = () => {
    onPress(product);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed,
      ]}
    >
      {product.imageUrl && (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        </View>
      )}
      
      <View style={styles.content}>
        <Text style={styles.source} numberOfLines={1}>
          {product.source}
        </Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={styles.priceContainer}>
          <Text style={styles.price}>
            ${product.price.toFixed(2)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

interface ProductCardSkeletonProps {
  index?: number;
}

export function ProductCardSkeleton({ index = 0 }: ProductCardSkeletonProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.imageContainer, styles.skeleton]} />
      <View style={styles.content}>
        <View style={[styles.skeletonLine, styles.skeletonSmall]} />
        <View style={[styles.skeletonLine, styles.skeletonMedium]} />
        <View style={[styles.skeletonLine, styles.skeletonLarge]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  imageContainer: {
    aspectRatio: 1,
    backgroundColor: Colors.gray[100],
  },
  image: {
    width: '100%',
    height: '100%',
  },
  content: {
    padding: Spacing.md,
    height: 100,
  },
  source: {
    fontSize: FontSizes.xs,
    color: Colors.gray[500],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  name: {
    fontSize: FontSizes.sm,
    color: Colors.gray[900],
    marginBottom: 'auto',
    lineHeight: 18,
  },
  priceContainer: {
    marginTop: Spacing.sm,
  },
  price: {
    fontSize: FontSizes.lg,
    fontWeight: '700',
    color: Colors.black,
  },
  skeleton: {
    backgroundColor: Colors.gray[200],
  },
  skeletonLine: {
    height: 12,
    backgroundColor: Colors.gray[200],
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  skeletonSmall: {
    width: '40%',
  },
  skeletonMedium: {
    width: '80%',
  },
  skeletonLarge: {
    width: '50%',
    height: 16,
    marginTop: 'auto',
  },
});

