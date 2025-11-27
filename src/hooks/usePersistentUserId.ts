/**
 * Hook for managing persistent user ID
 * Uses AsyncStorage to persist the user ID across app sessions
 */

import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageKeys } from '../constants';
import { generateUserId } from '../utils';

export function usePersistentUserId(): string {
  const [userId, setUserId] = useState<string>('');

  useEffect(() => {
    const initUserId = async () => {
      try {
        const existing = await AsyncStorage.getItem(StorageKeys.USER_ID);
        if (existing) {
          setUserId(existing);
          return;
        }

        const generated = generateUserId();
        await AsyncStorage.setItem(StorageKeys.USER_ID, generated);
        setUserId(generated);
      } catch (error) {
        console.error('Error initializing user ID:', error);
        // Fall back to a generated ID if storage fails
        const fallback = generateUserId();
        setUserId(fallback);
      }
    };

    initUserId();
  }, []);

  return userId;
}

