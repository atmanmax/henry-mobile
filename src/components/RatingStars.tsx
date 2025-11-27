/**
 * RatingStars Component
 * Displays star rating with review count
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSizes } from '../constants';

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  size?: 'small' | 'medium' | 'large';
}

export function RatingStars({ rating, reviewCount, size = 'medium' }: RatingStarsProps) {
  const starSize = size === 'small' ? 14 : size === 'large' ? 20 : 16;
  const textStyle = size === 'small' ? styles.textSmall : size === 'large' ? styles.textLarge : styles.textMedium;

  const renderStars = () => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <Ionicons key={i} name="star" size={starSize} color={Colors.yellow[500]} />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <Ionicons key={i} name="star-half" size={starSize} color={Colors.yellow[500]} />
        );
      } else {
        stars.push(
          <Ionicons key={i} name="star-outline" size={starSize} color={Colors.gray[300]} />
        );
      }
    }
    return stars;
  };

  return (
    <View style={styles.container}>
      <View style={styles.starsContainer}>{renderStars()}</View>
      <Text style={textStyle}>
        {rating.toFixed(1)}/5
        {reviewCount !== undefined && ` (${reviewCount.toLocaleString()} reviews)`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  textSmall: {
    fontSize: FontSizes.xs,
    color: Colors.gray[600],
  },
  textMedium: {
    fontSize: FontSizes.sm,
    color: Colors.gray[600],
  },
  textLarge: {
    fontSize: FontSizes.md,
    color: Colors.gray[600],
  },
});

