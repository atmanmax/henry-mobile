/**
 * Utility functions for the Henry Mobile App
 */

import type { ProductDetails, ProductStore, ProductVariant } from '../types';

/**
 * Placeholder image URL (transparent 1x1 pixel)
 */
export const PLACEHOLDER_IMAGE =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Get a valid image URL, returning placeholder if invalid
 */
export function getValidImageUrl(url: string | undefined | null): string {
  if (!url || url.trim() === '') {
    return PLACEHOLDER_IMAGE;
  }

  // Check if it's already a valid URL
  try {
    new URL(url);
    return url;
  } catch {
    // If it's a relative path starting with /, try to make it absolute
    if (url.startsWith('/')) {
      return `https://example.com${url}`;
    }
    // If it's a data URL, return as is
    if (url.startsWith('data:')) {
      return url;
    }
    // Otherwise return placeholder
    return PLACEHOLDER_IMAGE;
  }
}

/**
 * Extract merchant domain from URL
 */
export function extractMerchantDomain(url: string | undefined | null): string | null {
  if (!url || url.trim() === '') {
    return null;
  }

  try {
    const urlObj = new URL(url);
    let domain = urlObj.hostname;
    if (domain.startsWith('www.')) {
      domain = domain.substring(4);
    }
    return domain;
  } catch {
    return null;
  }
}

/**
 * Build a unique store key for selection
 */
export function buildStoreKey(store: ProductStore): string {
  const namePart = store.name || 'store';
  const linkPart = store.link || '';
  return `${namePart}::${linkPart}`;
}

/**
 * Parse price value from string
 */
export function parsePriceValue(rawPrice?: string): number {
  if (!rawPrice) {
    return 0;
  }
  const normalized = parseFloat(rawPrice.replace(/[^0-9.]/g, ''));
  return Number.isFinite(normalized) ? normalized : 0;
}

/**
 * Format price for display
 */
export function formatPrice(price: number): string {
  return price.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}

/**
 * Normalize cart item price
 */
export function normalizePrice(price: string | number): number {
  if (typeof price === 'number') {
    return price;
  }
  const parsed = Number.parseFloat(String(price).replace(/[^0-9.]/g, ''));
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Generate a random user ID
 */
export function generateUserId(): string {
  return `user_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Get variant priority for sorting (higher = more important)
 */
export function getVariantPriority(title: string): number {
  const normalized = title.toLowerCase();
  if (normalized.includes('size')) return 2;
  if (normalized.includes('color')) return 1;
  return 0;
}

/**
 * Build default variant selections from product details
 */
export function buildDefaultVariantSelections(
  details: ProductDetails
): Record<string, string> {
  const variants = details.productResults.variants;
  if (!variants || variants.length === 0) {
    return {};
  }

  return variants.reduce<Record<string, string>>((acc, variant) => {
    const selectedItem =
      variant.items.find((item) => item.selected && item.available !== false) ||
      variant.items.find((item) => item.available !== false) ||
      variant.items[0];

    if (selectedItem) {
      acc[variant.title] = selectedItem.name;
    }

    return acc;
  }, {});
}

/**
 * Find variant selection by keyword
 */
export function findVariantSelection(
  variants: ProductVariant[],
  selected: Record<string, string>,
  keyword: string
): { title: string; value: string } | null {
  const match = variants.find((variant) =>
    variant.title.toLowerCase().includes(keyword)
  );
  if (!match) return null;
  return {
    title: match.title,
    value: selected[match.title],
  };
}

/**
 * Merge variant selections when product changes
 */
export function mergeVariantSelections(
  details: ProductDetails,
  previousSelections?: Record<string, string>
): Record<string, string> {
  const defaults = buildDefaultVariantSelections(details);
  if (!previousSelections) {
    return defaults;
  }

  const variants = details.productResults.variants;
  if (!variants || variants.length === 0) {
    return defaults;
  }

  const remainingValues = new Set(Object.values(previousSelections));

  return variants.reduce<Record<string, string>>(
    (acc, variant) => {
      const matchByTitle = previousSelections[variant.title];
      if (matchByTitle && variant.items.some((item) => item.name === matchByTitle)) {
        acc[variant.title] = matchByTitle;
        remainingValues.delete(matchByTitle);
        return acc;
      }

      const fallbackMatch = variant.items.find((item) => remainingValues.has(item.name));
      if (fallbackMatch) {
        acc[variant.title] = fallbackMatch.name;
        remainingValues.delete(fallbackMatch.name);
      }

      return acc;
    },
    { ...defaults }
  );
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}…`;
}

