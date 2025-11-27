/**
 * Hook for managing cart count
 * Provides cart item count and refresh functionality
 */

import { useCallback, useEffect, useState } from 'react';
import { getCartItems } from '../services/henry';

export function useCartCount(userId: string) {
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshCartCount = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    try {
      const response = await getCartItems(userId);
      if (response.success && response.data) {
        setCartCount(response.data.products?.length ?? 0);
      }
    } catch (error) {
      console.error('Failed to fetch cart count:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const setCartCountValue = useCallback(
    (value: number | ((prev: number) => number)) => {
      setCartCount((prev) => (typeof value === 'function' ? value(prev) : value));
    },
    []
  );

  useEffect(() => {
    if (userId) {
      refreshCartCount();
    }
  }, [userId, refreshCartCount]);

  return {
    cartCount,
    cartCountLoading: loading,
    refreshCartCount,
    setCartCountValue,
  };
}

