/**
 * PriceDisplay Component
 * Displays product price with optional original price and discount
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';

interface PriceDisplayProps {
  price: string;
  originalPrice?: string | null;
  discount?: string | null;
  priceRange?: string;
}

export function PriceDisplay({
  price,
  originalPrice,
  discount,
  priceRange,
}: PriceDisplayProps) {
  // Format typical price range
  const formattedTypicalPrice = (() => {
    if (!priceRange) return null;
    const normalized = priceRange.trim();
    const [low, high] = normalized.split('-').map((value) => value.trim());
    if (low && high && low.replace(/\s+/g, '') === high.replace(/\s+/g, '')) {
      return `~${low}`;
    }
    return normalized;
  })();

  return (
    <View style={styles.container}>
      <View style={styles.priceRow}>
        <Text style={styles.price}>{price}</Text>
        {originalPrice && originalPrice !== price && (
          <Text style={styles.originalPrice}>{originalPrice}</Text>
        )}
        {discount && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discount}</Text>
          </View>
        )}
      </View>

      {formattedTypicalPrice && (
        <View style={styles.typicalPriceRow}>
          <View style={styles.typicalPriceIcon}>
            <Ionicons name="pricetag" size={14} color={Colors.primaryDark} />
          </View>
          <Text style={styles.typicalPriceText}>
            <Text style={styles.typicalPriceLabel}>Typical Price: </Text>
            {formattedTypicalPrice}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  price: {
    fontSize: FontSizes.hero,
    fontWeight: '700',
    color: Colors.primary,
  },
  originalPrice: {
    fontSize: FontSizes.xxl,
    fontWeight: '600',
    color: Colors.gray[400],
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  discountText: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    color: Colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  typicalPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  typicalPriceIcon: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typicalPriceText: {
    fontSize: FontSizes.sm,
    color: Colors.gray[600],
  },
  typicalPriceLabel: {
    fontWeight: '600',
    color: Colors.gray[900],
  },
});

