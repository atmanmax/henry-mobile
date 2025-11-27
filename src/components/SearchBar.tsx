/**
 * SearchBar Component
 * Search input with icon and submit functionality
 */

import React, { useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSizes } from '../constants';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  variant?: 'default' | 'header';
}

export function SearchBar({
  value,
  onChangeText,
  onSubmit,
  placeholder = 'Search products...',
  autoFocus = false,
  variant = 'default',
}: SearchBarProps) {
  const inputRef = useRef<TextInput>(null);

  const handleSubmit = () => {
    Keyboard.dismiss();
    onSubmit();
  };

  const handleClear = () => {
    onChangeText('');
    inputRef.current?.focus();
  };

  return (
    <View style={[styles.container, variant === 'header' && styles.headerContainer]}>
      <View style={styles.iconContainer}>
        <Ionicons name="search" size={20} color={Colors.gray[400]} />
      </View>
      
      <TextInput
        ref={inputRef}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={handleSubmit}
        placeholder={placeholder}
        placeholderTextColor={Colors.gray[400]}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
      />
      
      {value.length > 0 && (
        <Pressable onPress={handleClear} style={styles.clearButton}>
          <Ionicons name="close-circle" size={20} color={Colors.gray[400]} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: Colors.gray[200],
    paddingHorizontal: Spacing.lg,
    height: 56,
  },
  headerContainer: {
    height: 48,
    flex: 1,
    marginRight: Spacing.md,
  },
  iconContainer: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: FontSizes.lg,
    color: Colors.gray[900],
    paddingVertical: 0,
  },
  clearButton: {
    padding: Spacing.xs,
    marginLeft: Spacing.sm,
  },
});

