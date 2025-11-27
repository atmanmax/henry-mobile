/**
 * Header Component
 * App header with logo and cart button
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { HenryWordmark } from './HenryWordmark';
import { CartButton } from './CartButton';
import { Colors, Spacing } from '../constants';

interface HeaderProps {
  cartCount?: number;
  showLogo?: boolean;
  onCartPress?: () => void;
}

export function Header({ 
  cartCount = 0, 
  showLogo = true,
  onCartPress,
}: HeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleLogoPress = () => {
    router.replace('/');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        {showLogo ? (
          <Pressable onPress={handleLogoPress}>
            <HenryWordmark height={28} />
          </Pressable>
        ) : (
          <View style={styles.placeholder} />
        )}
        
        <CartButton count={cartCount} onPress={onCartPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    height: 56,
  },
  placeholder: {
    flex: 1,
  },
});

