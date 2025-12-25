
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
      // Add initial seller names to seed data
      const seeded = SEED_DATA.map(p => ({
        ...p,
        sellerName: p.sellerId === 'seller1' ? 'Mega Store' : 'Eco Shop',
        ratingCount: 1
      }));
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(seeded));
    }
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify([
        { id: 'user1', name: 'John Doe', email: 'john@example.com', password: 'password123', role: 'BUYER' },
        { id: 'seller1', name: 'Mega Store', email: 'seller@example.com', password: 'password123', role: 'SELLER' },
        { id: 'seller2', name: 'Eco Shop', email: 'seller2@example.com', password: 'password123', role: 'SELLER' },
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

  getUserById: (id: string): User | undefined => {
    return db.getUsers().find(u => u.id === id);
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

  updateProductRating: (productId: string, newRating: number) => {
    const products = db.getProducts();
    const index = products.findIndex(p => p.id === productId);
    if (index > -1) {
      const p = products[index];
      const count = p.ratingCount || 1;
      const currentTotal = p.rating * count;
      const updatedCount = count + 1;
      p.rating = Number(((currentTotal + newRating) / updatedCount).toFixed(1));
      p.ratingCount = updatedCount;
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
    }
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
    orders.push({ ...order, isRated: false });
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
  },

  markOrderAsRated: (orderId: string) => {
    const orders = db.getOrders();
    const index = orders.findIndex(o => o.id === orderId);
    if (index > -1) {
      orders[index].isRated = true;
      localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
    }
  }
};
