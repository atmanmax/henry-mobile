/**
 * Type definitions for Henry Mobile App
 * Mirrors the types from the Next.js implementation for API compatibility
 */

/** Product type for search results */
export interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  productLink: string;
  source: string;
}

/** Product store/merchant information */
export interface ProductStore {
  name: string;
  link: string;
  price: string;
  shipping?: string;
  total?: string;
  logo?: string;
  title?: string;
  rating?: number;
  reviews?: number;
  paymentMethods?: string;
  detailsAndOffers?: string[];
  discount?: string;
  extractedPrice?: number;
  originalPrice?: string;
  extractedOriginalPrice?: number;
  shippingExtracted?: number;
  extractedTotal?: number;
}

/** Product variant item */
export interface VariantItem {
  name: string;
  selected?: boolean;
  available?: boolean;
  id?: string;
}

/** Product variant group */
export interface ProductVariant {
  title: string;
  items: VariantItem[];
}

/** About the product information */
export interface AboutTheProduct {
  title?: string;
  link?: string;
  displayedLink?: string;
  icon?: string;
  description?: string;
  features?: Array<
    | string
    | {
        title?: string;
        label?: string;
        name?: string;
        value?: string;
        description?: string;
      }
  >;
  logo?: string;
}

/** Rating entry */
export interface RatingEntry {
  stars: number;
  amount: number;
}

/** Video information */
export interface ProductVideo {
  title?: string;
  link?: string;
  source?: string;
  channel?: string;
  duration?: string;
  thumbnail?: string;
  preview?: string;
}

/** Discussion/Forum item */
export interface DiscussionItem {
  snippet?: string;
  link?: string;
  topAnswer?: boolean;
  votes?: number;
}

/** Discussion/Forum information */
export interface ProductDiscussion {
  title?: string;
  link?: string;
  source?: string;
  icon?: string;
  date?: string;
  comments?: number;
  items?: DiscussionItem[];
}

/** More option (alternative product) */
export interface MoreOption {
  id?: string;
  title: string;
  thumbnail?: string;
  price?: string;
  extractedPrice?: number;
  originalPrice?: string;
  extractedOriginalPrice?: number;
  discount?: string;
  reviews?: number;
  rating?: number;
  link?: string;
}

/** User review */
export interface UserReview {
  title?: string;
  text?: string;
  userName?: string;
  source?: string;
  rating?: number;
  date?: string;
  icon?: string;
  images?: string[];
}

/** Related search */
export interface RelatedSearch {
  query: string;
  image?: string;
  link?: string;
}

/** Critic rating */
export interface CriticRating {
  source?: string;
  rating?: number;
  score?: number;
}

/** Product results from details API */
export interface ProductResults {
  title: string;
  brand: string;
  reviews: number;
  rating: number;
  image?: string;
  thumbnails?: string[];
  priceRange?: string;
  criticRatings?: CriticRating[];
  stores: ProductStore[];
  aboutTheProduct?: AboutTheProduct;
  ratings?: RatingEntry[];
  reviewsImages?: string[];
  videos?: ProductVideo[];
  discussionsAndForums?: ProductDiscussion[];
  moreOptions?: MoreOption[];
  userReviews?: UserReview[];
  variants: ProductVariant[];
}

/** Full product details response */
export interface ProductDetails {
  productResults: ProductResults;
  relatedSearches: RelatedSearch[];
}

/** Cart item */
export interface CartItem {
  productId: string;
  name: string;
  price: string | number;
  quantity: number;
  productImageLink?: string;
  productLink?: string;
  metadata?: Record<string, string>;
}

/** Search response from API */
export interface SearchResponse {
  success?: boolean;
  data?: Product[];
  pagination?: {
    nextCursor?: string | null;
  };
  error?: string;
  message?: string;
}

/** Product details response from API */
export interface ProductDetailsResponse {
  success?: boolean;
  data?: ProductDetails;
  error?: string;
  message?: string;
}

/** Cart items response from API */
export interface CartItemsResponse {
  success?: boolean;
  data?: {
    products?: CartItem[];
  };
  error?: string;
  message?: string;
}

/** Checkout response from API */
export interface CheckoutResponse {
  success?: boolean;
  data?: {
    checkout_url?: string;
  };
  error?: string;
  message?: string;
}

/** Add to cart request */
export interface AddToCartRequest {
  productsDetails: Array<{
    productId: string;
    name: string;
    price: string;
    quantity: number;
    productLink?: string;
    productImageLink?: string;
    metadata?: Record<string, string>;
  }>;
}

