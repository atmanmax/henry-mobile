/**
 * Henry API Service
 * 
 * This module provides a centralized interface for communicating with the Henry API.
 * It wraps the @henrylabs/sdk for React Native usage.
 */

import HenrySDK from '@henrylabs/sdk';
import { ApiConfig } from '../constants';
import type {
  Product,
  ProductDetails,
  CartItem,
  SearchResponse,
  ProductDetailsResponse,
  CartItemsResponse,
  CheckoutResponse,
  AddToCartRequest,
} from '../types';

// Initialize the Henry SDK
const getHenryClient = () => {
  const apiKey = ApiConfig.HENRY_API_KEY;
  
  if (!apiKey) {
    console.warn('Henry SDK: API key not configured. Set EXPO_PUBLIC_HENRY_API_KEY in your environment.');
    return null;
  }

  return new HenrySDK({
    apiKey,
    ...(ApiConfig.HENRY_ENV ? { environment: ApiConfig.HENRY_ENV } : {}),
    ...(ApiConfig.HENRY_BASE_URL ? { baseURL: ApiConfig.HENRY_BASE_URL } : {}),
  });
};

let henryClient: ReturnType<typeof getHenryClient> = null;

const getClient = () => {
  if (!henryClient) {
    henryClient = getHenryClient();
  }
  return henryClient;
};

/**
 * Search for products
 */
export async function searchProducts(
  query: string,
  cursor?: string | null
): Promise<SearchResponse> {
  const client = getClient();
  
  if (!client) {
    return {
      success: false,
      error: 'Henry SDK not initialized',
    };
  }

  try {
    const result = await client.products.search({
      query,
      limit: 10,
      ...(cursor ? { cursor } : {}),
    });
    
    return result as SearchResponse;
  } catch (error) {
    console.error('Search products error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to search products',
    };
  }
}

/**
 * Get product details
 */
export async function getProductDetails(
  productId: string,
  variantId?: string
): Promise<ProductDetailsResponse> {
  const client = getClient();
  
  if (!client) {
    return {
      success: false,
      error: 'Henry SDK not initialized',
    };
  }

  try {
    const query: { productId: string; variantId?: string } = variantId
      ? { productId, variantId }
      : { productId };
      
    const result = await client.products.retrieveDetails(query);
    return result as ProductDetailsResponse;
  } catch (error) {
    console.error('Get product details error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get product details',
    };
  }
}

/**
 * Get cart items
 */
export async function getCartItems(userId: string): Promise<CartItemsResponse> {
  const client = getClient();
  
  if (!client) {
    return {
      success: false,
      error: 'Henry SDK not initialized',
    };
  }

  try {
    const result = await client.cart.items.list({ 'x-user-id': userId });
    return result as CartItemsResponse;
  } catch (error) {
    console.error('Get cart items error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get cart items',
    };
  }
}

/**
 * Add item to cart
 */
export async function addToCart(
  userId: string,
  request: AddToCartRequest
): Promise<{ success: boolean; error?: string; message?: string }> {
  const client = getClient();
  
  if (!client) {
    return {
      success: false,
      error: 'Henry SDK not initialized',
    };
  }

  try {
    const result = await client.cart.items.add({
      ...request,
      'x-user-id': userId,
    });
    return result as { success: boolean; error?: string; message?: string };
  } catch (error) {
    console.error('Add to cart error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add to cart',
    };
  }
}

/**
 * Remove item from cart
 */
export async function removeFromCart(
  userId: string,
  productId: string
): Promise<{ success: boolean; error?: string; message?: string }> {
  const client = getClient();
  
  if (!client) {
    return {
      success: false,
      error: 'Henry SDK not initialized',
    };
  }

  try {
    const result = await client.cart.items.remove(productId, { 'x-user-id': userId });
    return result as { success: boolean; error?: string; message?: string };
  } catch (error) {
    console.error('Remove from cart error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to remove from cart',
    };
  }
}

/**
 * Create checkout session
 */
export async function createCheckout(userId: string): Promise<CheckoutResponse> {
  const client = getClient();
  
  if (!client) {
    return {
      success: false,
      error: 'Henry SDK not initialized',
    };
  }

  try {
    const result = await client.cart.createCheckout({
      'x-user-id': userId,
      auth: true,
    });
    return result as CheckoutResponse;
  } catch (error) {
    console.error('Create checkout error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create checkout',
    };
  }
}

export default {
  searchProducts,
  getProductDetails,
  getCartItems,
  addToCart,
  removeFromCart,
  createCheckout,
};

