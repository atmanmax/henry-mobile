/**
 * VariantSelector Component
 * Displays and allows selection of product variants (size, color, etc.)
 */

import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';
import type { ProductVariant } from '../types';

const MAX_VISIBLE_OPTIONS = 12;

interface VariantSelectorProps {
  variants: ProductVariant[];
  selectedVariants: Record<string, string>;
  onVariantSelect: (variantTitle: string, optionName: string) => void;
}

export function VariantSelector({
  variants,
  selectedVariants,
  onVariantSelect,
}: VariantSelectorProps) {
  const [expandedVariants, setExpandedVariants] = useState<Record<string, boolean>>({});

  if (!variants.length) {
    return null;
  }

  const toggleExpanded = (title: string) => {
    setExpandedVariants((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  return (
    <View style={styles.container}>
      {variants.map((variant) => {
        const selectedOption = selectedVariants[variant.title];
        const isExpanded = Boolean(expandedVariants[variant.title]);
        const baseVisibleItems = variant.items.slice(0, MAX_VISIBLE_OPTIONS);
        let hiddenCount = Math.max(0, variant.items.length - baseVisibleItems.length);

        // Ensure selected item is visible even if it's beyond MAX_VISIBLE_OPTIONS
        if (!isExpanded && hiddenCount > 0 && selectedOption) {
          const selectedItem = variant.items.find((item) => item.name === selectedOption);
          if (selectedItem && !baseVisibleItems.some((item) => item.name === selectedOption)) {
            baseVisibleItems.push(selectedItem);
            hiddenCount = Math.max(0, hiddenCount - 1);
          }
        }

        const isCollapsed = !isExpanded && hiddenCount > 0;
        const visibleItems = isCollapsed ? baseVisibleItems : variant.items;

        return (
          <View key={variant.title} style={styles.variantGroup}>
            <Text style={styles.variantTitle}>{variant.title}:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.optionsContainer}
            >
              {visibleItems.map((item) => {
                const isAvailable = item.available !== false;
                const isSelected = selectedVariants[variant.title] === item.name;
                const optionLabel = item.name?.trim() ?? '';
                const isCompactOption = optionLabel.length <= 2;

                return (
                  <Pressable
                    key={item.name}
                    disabled={!isAvailable}
                    onPress={() => {
                      if (isAvailable) {
                        onVariantSelect(variant.title, item.name);
                      }
                    }}
                    style={[
                      styles.option,
                      isCompactOption && styles.optionCompact,
                      isSelected && styles.optionSelected,
                      !isAvailable && styles.optionDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                        !isAvailable && styles.optionTextDisabled,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </Pressable>
                );
              })}

              {isCollapsed && hiddenCount > 0 && (
                <Pressable
                  onPress={() => toggleExpanded(variant.title)}
                  style={styles.moreButton}
                >
                  <Text style={styles.moreButtonText}>+{hiddenCount} more</Text>
                </Pressable>
              )}
            </ScrollView>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.lg,
  },
  variantGroup: {
    gap: Spacing.md,
  },
  variantTitle: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  optionsContainer: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  option: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.gray[300],
    backgroundColor: Colors.white,
  },
  optionCompact: {
    width: 48,
    height: 48,
    paddingHorizontal: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionDisabled: {
    backgroundColor: Colors.gray[100],
    borderColor: Colors.gray[200],
  },
  optionText: {
    fontSize: FontSizes.sm,
    fontWeight: '500',
    color: Colors.gray[800],
    textAlign: 'center',
  },
  optionTextSelected: {
    color: Colors.white,
  },
  optionTextDisabled: {
    color: Colors.gray[400],
  },
  moreButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.gray[300],
    backgroundColor: Colors.white,
  },
  moreButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: '500',
    color: Colors.gray[600],
  },
});

