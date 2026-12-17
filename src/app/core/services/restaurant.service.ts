import { Injectable, signal, computed } from '@angular/core';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  qty: number;
  kotPrinted?: boolean;
}

export type KitchenStatus = 'pending' | 'preparing' | 'ready' | 'served';

export interface RestaurantOrder {
  id: string;
  orderNo: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  orderType: 'dine-in' | 'takeaway' | 'delivery';
  tableNo?: number;
  customerName?: string;
  items: OrderItem[];
  kitchenStatus: KitchenStatus;
  status: 'open' | 'paid';
  paymentMode?: 'cash' | 'upi' | 'card';
  totalAmount: number;
}

const DEFAULT_CATEGORIES: string[] = [
  'Starters',
  'Main Course',
  'Breads',
  'Rice & Biryani',
  'Snacks & Fast Food',
  'Drinks',
  'Desserts'
];

const DEFAULT_MENU: MenuItem[] = [
  { id: 'm1', name: 'Paneer Tikka', category: 'Starters', price: 240, isVeg: true, isAvailable: true },
  { id: 'm2', name: 'Veg Manchurian', category: 'Starters', price: 190, isVeg: true, isAvailable: true },
  { id: 'm3', name: 'Butter Paneer Masala', category: 'Main Course', price: 260, isVeg: true, isAvailable: true },
  { id: 'm4', name: 'Dal Tadka', category: 'Main Course', price: 180, isVeg: true, isAvailable: true },
  { id: 'm5', name: 'Butter Naan', category: 'Breads', price: 50, isVeg: true, isAvailable: true },
  { id: 'm6', name: 'Tandoori Roti', category: 'Breads', price: 30, isVeg: true, isAvailable: true },
  { id: 'm7', name: 'Jeera Rice', category: 'Rice & Biryani', price: 150, isVeg: true, isAvailable: true },
  { id: 'm8', name: 'Veg Biryani', category: 'Rice & Biryani', price: 220, isVeg: true, isAvailable: true },
  { id: 'm9', name: 'Masala Chaas', category: 'Drinks', price: 45, isVeg: true, isAvailable: true },
  { id: 'm10', name: 'Cold Coffee', category: 'Drinks', price: 90, isVeg: true, isAvailable: true },
  { id: 'm11', name: 'Gulab Jamun (2 Pcs)', category: 'Desserts', price: 70, isVeg: true, isAvailable: true },
  { id: 'm12', name: 'Chicken Tikka', category: 'Starters', price: 290, isVeg: false, isAvailable: true }
];

@Injectable({ providedIn: 'root' })
export class RestaurantService {
  private readonly MENU_KEY = 'rest_menu_items';
  private readonly CATS_KEY = 'rest_categories';
  private readonly ORDERS_KEY = 'rest_orders';
  private readonly TABLE_COUNT = 10;

  menu = signal<MenuItem[]>(this.loadMenu());
  categories = signal<string[]>(this.loadCategories());
  orders = signal<RestaurantOrder[]>(this.loadOrders());

  tableNumbers = Array.from({ length: this.TABLE_COUNT }, (_, i) => i + 1);

  openOrders = computed(() => this.orders().filter(o => o.status === 'open'));
  paidOrders = computed(() => this.orders().filter(o => o.status === 'paid'));

  private loadCategories(): string[] {
    try {
      const raw = localStorage.getItem(this.CATS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    localStorage.setItem(this.CATS_KEY, JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  }

  private saveCategories(list: string[]): void {
    this.categories.set(list);
    localStorage.setItem(this.CATS_KEY, JSON.stringify(list));
  }

  addCategory(name: string): void {
    const clean = name.trim();
    if (!clean || this.categories().includes(clean)) return;
    this.saveCategories([...this.categories(), clean]);
  }

  renameCategory(oldName: string, newName: string): void {
    const clean = newName.trim();
    if (!clean) return;
    this.saveCategories(this.categories().map(c => (c === oldName ? clean : c)));
    this.saveMenu(this.menu().map(m => (m.category === oldName ? { ...m, category: clean } : m)));
  }

  deleteCategory(name: string): void {
    this.saveCategories(this.categories().filter(c => c !== name));
  }

  private loadMenu(): MenuItem[] {
    try {
      const raw = localStorage.getItem(this.MENU_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    localStorage.setItem(this.MENU_KEY, JSON.stringify(DEFAULT_MENU));
    return DEFAULT_MENU;
  }

  private loadOrders(): RestaurantOrder[] {
    try {
      const raw = localStorage.getItem(this.ORDERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveMenu(list: MenuItem[]): void {
    this.menu.set(list);
    localStorage.setItem(this.MENU_KEY, JSON.stringify(list));
  }

  private saveOrders(list: RestaurantOrder[]): void {
    this.orders.set(list);
    localStorage.setItem(this.ORDERS_KEY, JSON.stringify(list));
  }

  getTableOrder(tableNo: number): RestaurantOrder | undefined {
    return this.openOrders().find(o => o.orderType === 'dine-in' && o.tableNo === tableNo);
  }

  addMenuItem(item: Omit<MenuItem, 'id'>): void {
    const newItem: MenuItem = { ...item, id: `m-${Date.now()}` };
    this.saveMenu([newItem, ...this.menu()]);
  }

  updateMenuItem(id: string, patch: Partial<MenuItem>): void {
    this.saveMenu(this.menu().map(m => (m.id === id ? { ...m, ...patch } : m)));
  }

  deleteMenuItem(id: string): void {
    this.saveMenu(this.menu().filter(m => m.id !== id));
  }

  saveOrder(order: Omit<RestaurantOrder, 'id' | 'orderNo' | 'date' | 'createdAt'>, existingId?: string): RestaurantOrder {
    const total = order.items.reduce((s, i) => s + i.qty * i.price, 0);
    if (existingId) {
      let updated!: RestaurantOrder;
      const next = this.orders().map(o => {
        if (o.id === existingId) {
          updated = { ...o, ...order, totalAmount: total };
          return updated;
        }
        return o;
      });
      this.saveOrders(next);
      return updated;
    }

    const created: RestaurantOrder = {
      ...order,
      id: `ord-${Date.now()}`,
      orderNo: `KOT-${Date.now().toString().slice(-4)}`,
      date: new Date().toLocaleDateString('en-CA'),
      createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      totalAmount: total
    };
    this.saveOrders([created, ...this.orders()]);
    return created;
  }

  settleOrder(orderId: string, paymentMode: 'cash' | 'upi' | 'card'): RestaurantOrder | undefined {
    let settled: RestaurantOrder | undefined;
    const next = this.orders().map(o => {
      if (o.id === orderId) {
        settled = { ...o, status: 'paid', paymentMode, kitchenStatus: 'served' };
        return settled;
      }
      return o;
    });
    this.saveOrders(next);
    return settled;
  }

  updateKitchenStatus(orderId: string, kitchenStatus: KitchenStatus): void {
    this.saveOrders(this.orders().map(o => (o.id === orderId ? { ...o, kitchenStatus } : o)));
  }
}
