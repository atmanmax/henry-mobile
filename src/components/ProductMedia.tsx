/**
 * ProductMedia Component
 * Displays product images with thumbnail navigation
 */

import React from 'react';
import { View, ScrollView, Pressable, StyleSheet, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing } from '../constants';
import type { ProductDetails } from '../types';
import { getValidImageUrl } from '../utils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAIN_IMAGE_SIZE = SCREEN_WIDTH - Spacing.lg * 2;
const THUMBNAIL_SIZE = 56;

interface ProductMediaProps {
  productDetails: ProductDetails | null;
  productName: string;
  fallbackImage: string;
  selectedThumbnailIndex: number;
  onThumbnailSelect: (index: number) => void;
  showSkeleton?: boolean;
  onImagePress?: (imageUrl: string) => void;
}

export function ProductMedia({
  productDetails,
  productName,
  fallbackImage,
  selectedThumbnailIndex,
  onThumbnailSelect,
  showSkeleton,
  onImagePress,
}: ProductMediaProps) {
  if (!productDetails || showSkeleton) {
    return <ProductMediaSkeleton />;
  }

  const productResults = productDetails.productResults;
  const thumbnails = productResults.thumbnails ?? [];
  const activeImage = thumbnails[selectedThumbnailIndex] || productResults.image || fallbackImage;
  const validImageUrl = getValidImageUrl(activeImage);

  const handleMainImagePress = () => {
    if (activeImage && onImagePress) {
      onImagePress(activeImage);
    }
  };

  return (
    <View style={styles.container}>
      {/* Main Image */}
      <Pressable onPress={handleMainImagePress} style={styles.mainImageContainer}>
        {validImageUrl ? (
          <Image
            source={{ uri: validImageUrl }}
            style={styles.mainImage}
            contentFit="contain"
            transition={200}
          />
        ) : (
          <View style={styles.placeholderContainer}>
            <Ionicons name="image-outline" size={64} color={Colors.gray[400]} />
          </View>
        )}
      </Pressable>

      {/* Thumbnails */}
      {thumbnails.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.thumbnailScroll}
          contentContainerStyle={styles.thumbnailContainer}
        >
          {thumbnails.map((thumbnail, index) => (
            <Pressable
              key={`thumbnail-${index}`}
              onPress={() => onThumbnailSelect(index)}
              style={[
                styles.thumbnail,
                selectedThumbnailIndex === index && styles.thumbnailSelected,
              ]}
            >
              <Image
                source={{ uri: getValidImageUrl(thumbnail) }}
                style={styles.thumbnailImage}
                contentFit="contain"
                transition={100}
              />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function ProductMediaSkeleton() {
  return (
    <View style={styles.container}>
      <View style={[styles.mainImageContainer, styles.skeleton]} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.thumbnailScroll}
        contentContainerStyle={styles.thumbnailContainer}
      >
        {[0, 1, 2, 3].map((index) => (
          <View key={`skeleton-${index}`} style={[styles.thumbnail, styles.skeleton]} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  mainImageContainer: {
    width: MAIN_IMAGE_SIZE,
    height: MAIN_IMAGE_SIZE * 0.8,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray[50],
  },
  thumbnailScroll: {
    marginHorizontal: -Spacing.lg,
  },
  thumbnailContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  thumbnail: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.gray[200],
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  thumbnailSelected: {
    borderColor: Colors.primary,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  skeleton: {
    backgroundColor: Colors.gray[200],
  },
});

