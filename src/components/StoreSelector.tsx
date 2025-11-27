/**
 * StoreSelector Component
 * Displays and allows selection of product stores/merchants
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';
import type { ProductStore } from '../types';
import { buildStoreKey, getValidImageUrl } from '../utils';

interface StoreSelectorProps {
  stores: ProductStore[];
  selectedStoreKey: string | null;
  onStoreSelect: (storeKey: string) => void;
}

export function StoreSelector({
  stores,
  selectedStoreKey,
  onStoreSelect,
}: StoreSelectorProps) {
  if (!stores || stores.length === 0) {
    return null;
  }

  // For single store, just show the store info
  if (stores.length === 1) {
    const store = stores[0];
    return (
      <View style={styles.singleStoreContainer}>
        <StoreIcon store={store} />
        <Text style={styles.storeName}>{store.name}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Select Store:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storesContainer}
      >
        {stores.map((store) => {
          const storeKey = buildStoreKey(store);
          const isSelected = selectedStoreKey === storeKey;

          return (
            <Pressable
              key={storeKey}
              onPress={() => onStoreSelect(storeKey)}
              style={[styles.storeItem, isSelected && styles.storeItemSelected]}
            >
              <StoreIcon store={store} size={40} />
              <Text style={[styles.storeItemName, isSelected && styles.storeItemNameSelected]} numberOfLines={1}>
                {store.name}
              </Text>
              <Text style={[styles.storeItemPrice, isSelected && styles.storeItemPriceSelected]}>
                {store.price}
              </Text>
              {isSelected && (
                <View style={styles.checkmark}>
                  <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface StoreIconProps {
  store: ProductStore;
  size?: number;
}

function StoreIcon({ store, size = 40 }: StoreIconProps) {
  const logoUrl = store.logo ? getValidImageUrl(store.logo) : null;

  if (logoUrl) {
    return (
      <View style={[styles.storeIcon, { width: size, height: size }]}>
        <Image
          source={{ uri: logoUrl }}
          style={styles.storeIconImage}
          contentFit="cover"
        />
      </View>
    );
  }

  return (
    <View style={[styles.storeIconPlaceholder, { width: size, height: size }]}>
      <Text style={styles.storeIconText}>
        {(store.name || 'S').slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.gray[500],
    textTransform: 'uppercase',
  },
  storesContainer: {
    gap: Spacing.sm,
  },
  singleStoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  storeIcon: {
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.gray[200],
    backgroundColor: Colors.white,
  },
  storeIconImage: {
    width: '100%',
    height: '100%',
  },
  storeIconPlaceholder: {
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeIconText: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[500],
  },
  storeName: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  storeItem: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    backgroundColor: Colors.white,
    alignItems: 'center',
    minWidth: 100,
    gap: Spacing.xs,
  },
  storeItemSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  storeItemName: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.gray[900],
    maxWidth: 80,
    textAlign: 'center',
  },
  storeItemNameSelected: {
    color: Colors.primaryDark,
  },
  storeItemPrice: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    color: Colors.gray[700],
  },
  storeItemPriceSelected: {
    color: Colors.primaryDark,
  },
  checkmark: {
    position: 'absolute',
    top: Spacing.xs,
    right: Spacing.xs,
  },
});

