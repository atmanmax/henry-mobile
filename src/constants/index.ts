/**
 * Application constants and configuration
 */

/** Henry brand colors */
export const Colors = {
  primary: '#44c57e',
  primaryDark: '#1b8451',
  primaryLight: '#ebf8f1',
  primaryHover: '#3aaa6a',
  white: '#ffffff',
  black: '#000000',
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },
  red: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    600: '#dc2626',
    700: '#b91c1c',
  },
  yellow: {
    500: '#eab308',
  },
} as const;

/** Spacing constants */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** Font sizes */
export const FontSizes = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 20,
  xxxl: 24,
  heading: 28,
  hero: 32,
} as const;

/** Border radius */
export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  full: 9999,
} as const;

/** Search placeholder texts */
export const SEARCH_PLACEHOLDERS = [
  'Yoga mats with good grip',
  'Nike shoes',
  'Summer dresses',
  'Wireless headphones',
  'Organic skincare',
  'Running gear',
];

/** Storage keys */
export const StorageKeys = {
  USER_ID: 'henry-user-id',
} as const;

/** API configuration */
export const ApiConfig = {
  // The base URL for Henry API - configured via environment
  // In production, this should be set via app.config.js or .env
  HENRY_API_KEY: process.env.EXPO_PUBLIC_HENRY_API_KEY || '',
  HENRY_ENV: (process.env.EXPO_PUBLIC_HENRY_ENV as 'sandbox' | 'production') || 'sandbox',
  HENRY_BASE_URL: process.env.EXPO_PUBLIC_HENRY_BASE_URL || undefined,
} as const;

/** WebView URLs */
export const WebViewUrls = {
  // Base URL for checkout - will be populated from API response
  CHECKOUT_BASE: 'https://checkout.henry.ai',
} as const;

/** Animation durations */
export const AnimationDurations = {
  fast: 150,
  normal: 300,
  slow: 500,
} as const;

