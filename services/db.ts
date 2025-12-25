
import { User, Product, Order } from '../types';
import { INITIAL_PRODUCTS as SEED_DATA } from '../constants';

const KEYS = {
  USERS: 'lumina_users',
  PRODUCTS: 'lumina_products',
  ORDERS: 'lumina_orders',
  CURRENT_USER: 'lumina_current_user'
};

export const db = {
  init: () => {
    if (!localStorage.getItem(KEYS.PRODUCTS)) {
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(SEED_DATA));
    }
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify([
        { id: 'user1', name: 'John Doe', email: 'john@example.com', password: 'password123', role: 'BUYER' },
        { id: 'seller1', name: 'Mega Store', email: 'seller@example.com', password: 'password123', role: 'SELLER' },
        { id: 'admin1', name: 'System Admin', email: 'admin@lumina.com', password: 'adminpassword', role: 'ADMIN' }
      ]));
    }
    if (!localStorage.getItem(KEYS.ORDERS)) {
      localStorage.setItem(KEYS.ORDERS, JSON.stringify([]));
    }
  },

  getProducts: (): Product[] => {
    return JSON.parse(localStorage.getItem(KEYS.PRODUCTS) || '[]');
  },

  getUsers: (): User[] => {
    return JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
  },

  saveProduct: (product: Product) => {
    const products = db.getProducts();
    const index = products.findIndex(p => p.id === product.id);
    if (index > -1) {
      products[index] = product;
    } else {
      products.push(product);
    }
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  },

  deleteProduct: (id: string) => {
    const products = db.getProducts().filter(p => p.id !== id);
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  },

  getOrders: (): Order[] => {
    return JSON.parse(localStorage.getItem(KEYS.ORDERS) || '[]');
  },

  addOrder: (order: Order) => {
    const orders = db.getOrders();
    orders.push(order);
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
  }
};
