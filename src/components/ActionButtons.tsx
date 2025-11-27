/**
 * ActionButtons Component
 * Add to Cart and Buy Now buttons with loading states
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';

interface ActionButtonsProps {
  canSubmit: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
  addingToCart: boolean;
  addedToCartSuccess: boolean;
  loadingCheckout: boolean;
  loadingMessage?: string;
  errorMessage?: string | null;
}

export function ActionButtons({
  canSubmit,
  onAddToCart,
  onBuyNow,
  addingToCart,
  addedToCartSuccess,
  loadingCheckout,
  loadingMessage = 'Processing...',
  errorMessage,
}: ActionButtonsProps) {
  return (
    <View style={styles.container}>
      {/* Add to Cart Button */}
      <Pressable
        onPress={onAddToCart}
        disabled={addingToCart || !canSubmit}
        style={[
          styles.primaryButton,
          (!canSubmit || addingToCart) && styles.buttonDisabled,
        ]}
      >
        {addingToCart ? (
          <ActivityIndicator color={Colors.white} />
        ) : addedToCartSuccess ? (
          <View style={styles.buttonContent}>
            <Ionicons name="checkmark" size={20} color={Colors.white} />
            <Text style={styles.primaryButtonText}>Added to Cart</Text>
          </View>
        ) : (
          <Text style={styles.primaryButtonText}>Add to Cart</Text>
        )}
      </Pressable>

      {/* Buy Now Button */}
      <Pressable
        onPress={onBuyNow}
        disabled={loadingCheckout || !canSubmit}
        style={[
          styles.secondaryButton,
          (!canSubmit || loadingCheckout) && styles.buttonDisabled,
        ]}
      >
        {loadingCheckout ? (
          <View style={styles.buttonContent}>
            <ActivityIndicator color={Colors.primaryDark} />
            <Text style={styles.secondaryButtonText}>{loadingMessage}</Text>
          </View>
        ) : (
          <Text style={styles.secondaryButtonText}>Buy Now</Text>
        )}
      </Pressable>

      {/* Error Message */}
      {errorMessage && (
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={16} color={Colors.red[700]} />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
    paddingTop: Spacing.lg,
  },
  primaryButton: {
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
    minHeight: 56,
  },
  secondaryButton: {
    backgroundColor: Colors.white,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryDark,
    minHeight: 56,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  primaryButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.white,
  },
  secondaryButtonText: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.primaryDark,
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
});

