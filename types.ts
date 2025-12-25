
export enum UserRole {
  BUYER = 'BUYER',
  SELLER = 'SELLER',
  ADMIN = 'ADMIN'
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  profileImage?: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  stock: number;
  sellerId: string;
  sellerName?: string; // Cache for display
  imageUrl: string;
  rating: number;
  ratingCount?: number; // Track number of ratings
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id: string;
  buyerId: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'completed' | 'shipped';
  createdAt: string;
  shippingAddress: string;
  isRated?: boolean;
}

export interface FilterState {
  category: string[];
  priceRange: [number, number];
  brand: string[];
  searchQuery: string;
}
