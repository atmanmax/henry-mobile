/**
 * QuantitySelector Component
 * Increment/decrement quantity control
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';

interface QuantitySelectorProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  max?: number;
}

export function QuantitySelector({
  quantity,
  onIncrement,
  onDecrement,
  min = 1,
  max = 99,
}: QuantitySelectorProps) {
  const canDecrement = quantity > min;
  const canIncrement = quantity < max;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Quantity</Text>
      <View style={styles.controls}>
        <Pressable
          onPress={onDecrement}
          disabled={!canDecrement}
          style={[styles.button, !canDecrement && styles.buttonDisabled]}
        >
          <Text style={[styles.buttonText, !canDecrement && styles.buttonTextDisabled]}>
            −
          </Text>
        </Pressable>
        
        <Text style={styles.quantity}>{quantity}</Text>
        
        <Pressable
          onPress={onIncrement}
          disabled={!canIncrement}
          style={[styles.button, !canIncrement && styles.buttonDisabled]}
        >
          <Text style={[styles.buttonText, !canIncrement && styles.buttonTextDisabled]}>
            +
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  label: {
    fontSize: FontSizes.lg,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    alignSelf: 'flex-start',
    padding: Spacing.xs,
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontSize: FontSizes.xxl,
    fontWeight: '400',
    color: Colors.gray[600],
    lineHeight: 24,
  },
  buttonTextDisabled: {
    color: Colors.gray[400],
  },
  quantity: {
    fontSize: FontSizes.xxl,
    fontWeight: '600',
    color: Colors.gray[900],
    minWidth: 40,
    textAlign: 'center',
  },
});

