import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RestaurantService, OrderItem, RestaurantOrder } from '../../core/services/restaurant.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-restaurant-pos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">POS &amp; KOT Billing</h1>
          <p class="shop-subtitle">Select dishes, send KOT to kitchen, and print the customer bill.</p>
        </div>
        <div class="type-pills">
          <button (click)="setOrderType('dine-in')" [class.pill-active]="orderType === 'dine-in'" class="pill-btn">🍽 Dine-In</button>
          <button (click)="setOrderType('takeaway')" [class.pill-active]="orderType === 'takeaway'" class="pill-btn">🛍 Takeaway</button>
          <button (click)="setOrderType('delivery')" [class.pill-active]="orderType === 'delivery'" class="pill-btn">🛵 Delivery</button>
        </div>
      </div>

      <div class="pos-grid">
        <!-- Left: Category Filter + Menu Items -->
        <div class="shop-card">
          <div class="menu-top">
            <input
              type="text"
              [(ngModel)]="searchText"
              (ngModelChange)="searchSignal.set($event)"
              placeholder="Search dish name..."
              class="shop-input" />
            <div class="cat-chips">
              <button (click)="selectedCat.set('All')" [class.cat-active]="selectedCat() === 'All'" class="cat-chip">All</button>
              @for (cat of categories(); track cat) {
                <button (click)="selectedCat.set(cat)" [class.cat-active]="selectedCat() === cat" class="cat-chip">{{ cat }}</button>
              }
            </div>
          </div>

          <div class="menu-grid">
            @for (item of filteredMenu(); track item.id) {
              <button type="button" (click)="addDish(item)" class="dish-card">
                <div class="dish-top">
                  <span class="veg-dot" [class.nonveg]="!item.isVeg"></span>
                  <span class="dish-cat">{{ item.category }}</span>
                </div>
                <div class="dish-name">{{ item.name }}</div>
                <div class="dish-price">₹{{ item.price }}</div>
              </button>
            }
          </div>
        </div>

        <!-- Right: Order / KOT / Settle -->
        <div class="shop-card order-panel">
          <div class="order-meta">
            @if (orderType === 'dine-in') {
              <div class="form-group">
                <label>Table No</label>
                <select [(ngModel)]="tableNo" (ngModelChange)="loadTableOrder($event)" class="shop-input">
                  @for (t of rest.tableNumbers; track t) {
                    <option [value]="t">Table {{ t }}</option>
                  }
                </select>
              </div>
            }
            <div class="form-group">
              <label>Customer / Guest Name</label>
              <input type="text" [(ngModel)]="customerName" placeholder="Walk-in" class="shop-input" />
            </div>
          </div>

          <h3 class="sub-head">Order Items</h3>
          @if (lines().length === 0) {
            <div class="empty-cart">Tap dishes on the left to add them to this order.</div>
          } @else {
            <div class="cart-list">
              @for (line of lines(); track line.menuItemId; let i = $index) {
                <div class="cart-row">
                  <div class="cart-name">{{ line.name }}</div>
                  <div class="qty-ctrl">
                    <button type="button" (click)="changeQty(i, -1)" class="q-btn">-</button>
                    <span>{{ line.qty }}</span>
                    <button type="button" (click)="changeQty(i, 1)" class="q-btn">+</button>
                  </div>
                  <div class="cart-amt">₹{{ (line.qty * line.price).toLocaleString('en-IN') }}</div>
                </div>
              }
            </div>
          }

          <div class="total-bar">
            <span>Total Bill</span>
            <span>₹{{ totalAmount().toLocaleString('en-IN') }}</span>
          </div>

          <div class="pay-modes">
            <button type="button" (click)="paymentMode = 'cash'" [class.pay-active]="paymentMode === 'cash'" class="pay-btn">Cash</button>
            <button type="button" (click)="paymentMode = 'upi'" [class.pay-active]="paymentMode === 'upi'" class="pay-btn">UPI</button>
            <button type="button" (click)="paymentMode = 'card'" [class.pay-active]="paymentMode === 'card'" class="pay-btn">Card</button>
          </div>

          <div class="action-stack">
            <button type="button" (click)="saveAndPrintKot()" [disabled]="lines().length === 0" class="btn-kot">
              🍳 Save Order &amp; Print KOT
            </button>
            <button type="button" (click)="settleAndPrintBill()" [disabled]="lines().length === 0" class="btn-settle">
              🧾 Settle &amp; Print Bill (A4)
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }

    .type-pills { display: flex; gap: 0.45rem; background: #e2e8f0; padding: 0.3rem; border-radius: 10px; }
    .pill-btn { padding: 0.5rem 0.95rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.85rem; color: #475569; cursor: pointer; }
    .pill-active { background: #fff; color: #ea580c; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .pos-grid { display: grid; grid-template-columns: 1.55fr 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .pos-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .menu-top { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1rem; }
    .shop-input { width: 100%; padding: 0.58rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .cat-chips { display: flex; gap: 0.45rem; flex-wrap: wrap; }
    .cat-chip { padding: 0.35rem 0.8rem; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; font-size: 0.8rem; font-weight: 600; color: #475569; cursor: pointer; }
    .cat-active { background: #ffedd5; border-color: #fb923c; color: #c2410c; }

    .menu-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.65rem; }
    .dish-card { text-align: left; padding: 0.75rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; cursor: pointer; transition: all 0.15s; display: flex; flex-direction: column; gap: 0.3rem; }
    .dish-card:hover { border-color: #ea580c; background: #fff7ed; }
    .dish-top { display: flex; align-items: center; gap: 0.4rem; }
    .veg-dot { width: 9px; height: 9px; border-radius: 50%; background: #16a34a; display: inline-block; }
    .veg-dot.nonveg { background: #dc2626; }
    .dish-cat { font-size: 0.7rem; color: #64748b; }
    .dish-name { font-weight: 600; font-size: 0.88rem; color: #0f172a; }
    .dish-price { font-weight: 700; font-size: 0.9rem; color: #ea580c; }

    .order-panel { display: flex; flex-direction: column; gap: 0.9rem; position: sticky; top: 80px; }
    .order-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.25rem; }
    .form-group label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .sub-head { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0; }
    .empty-cart { text-align: center; padding: 1.75rem; color: #64748b; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1; font-size: 0.85rem; }

    .cart-list { display: flex; flex-direction: column; gap: 0.5rem; max-height: 260px; overflow-y: auto; }
    .cart-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid #f1f5f9; font-size: 0.875rem; }
    .cart-name { flex: 1; font-weight: 500; color: #0f172a; }
    .qty-ctrl { display: flex; align-items: center; gap: 0.45rem; }
    .q-btn { width: 24px; height: 24px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; cursor: pointer; }
    .cart-amt { width: 70px; text-align: right; font-weight: 600; }

    .total-bar { display: flex; justify-content: space-between; font-size: 1.2rem; font-weight: 800; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 0.75rem; }
    .pay-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.45rem; }
    .pay-btn { padding: 0.5rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; font-size: 0.82rem; color: #475569; cursor: pointer; }
    .pay-active { background: #fff7ed; border-color: #ea580c; color: #c2410c; }

    .action-stack { display: flex; flex-direction: column; gap: 0.55rem; }
    .btn-kot { width: 100%; padding: 0.75rem; border-radius: 10px; border: none; background: #ea580c; color: #fff; font-weight: 700; cursor: pointer; }
    .btn-kot:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-settle { width: 100%; padding: 0.8rem; border-radius: 10px; border: none; background: #16a34a; color: #fff; font-weight: 700; cursor: pointer; }
    .btn-settle:disabled { opacity: 0.55; cursor: not-allowed; }
  `]
})
export class RestaurantPosComponent implements OnInit {
  rest = inject(RestaurantService);
  private dashboardService = inject(DashboardService);
  private notify = inject(NotificationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  shopName = signal('Our Restaurant');
  orderType: 'dine-in' | 'takeaway' | 'delivery' = 'dine-in';
  tableNo = 1;
  customerName = 'Walk-in';
  paymentMode: 'cash' | 'upi' | 'card' = 'cash';
  editingOrderId: string | undefined;

  searchText = '';
  searchSignal = signal('');
  selectedCat = signal('All');
  lines = signal<OrderItem[]>([]);

  categories = computed(() => {
    const set = new Set(this.rest.menu().filter(m => m.isAvailable).map(m => m.category));
    return Array.from(set);
  });

  filteredMenu = computed(() => {
    const q = this.searchSignal().trim().toLowerCase();
    const cat = this.selectedCat();
    return this.rest.menu().filter(m => {
      if (!m.isAvailable) return false;
      if (cat !== 'All' && m.category !== cat) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  totalAmount = computed(() => this.lines().reduce((s, l) => s + l.qty * l.price, 0));

  ngOnInit(): void {
    this.dashboardService.getBusinessProfile().subscribe({
      next: (res) => {
        if (res.data?.name) this.shopName.set(res.data.name);
      },
      error: () => {}
    });

    const qp = this.route.snapshot.queryParamMap;
    const t = Number(qp.get('table'));
    const type = qp.get('type') as any;
    const orderId = qp.get('orderId');

    if (orderId) {
      const existing = this.rest.orders().find(o => o.id === orderId);
      if (existing) this.populateOrder(existing);
    } else if (type === 'takeaway' || type === 'delivery') {
      this.orderType = type;
    } else if (t >= 1) {
      this.tableNo = t;
      this.loadTableOrder(t);
    } else {
      this.loadTableOrder(1);
    }
  }

  setOrderType(t: 'dine-in' | 'takeaway' | 'delivery'): void {
    this.orderType = t;
    if (t === 'dine-in') {
      this.loadTableOrder(this.tableNo);
    } else {
      this.editingOrderId = undefined;
      this.lines.set([]);
    }
  }

  loadTableOrder(t: number): void {
    this.tableNo = Number(t);
    const existing = this.rest.getTableOrder(this.tableNo);
    if (existing) {
      this.populateOrder(existing);
    } else {
      this.editingOrderId = undefined;
      this.customerName = 'Walk-in';
      this.lines.set([]);
    }
  }

  private populateOrder(ord: RestaurantOrder): void {
    this.editingOrderId = ord.id;
    this.orderType = ord.orderType;
    if (ord.tableNo) this.tableNo = ord.tableNo;
    this.customerName = ord.customerName || 'Walk-in';
    this.lines.set(ord.items.map(i => ({ ...i })));
  }

  addDish(item: any): void {
    const cur = [...this.lines()];
    const existing = cur.find(l => l.menuItemId === item.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cur.push({ menuItemId: item.id, name: item.name, price: item.price, qty: 1 });
    }
    this.lines.set(cur);
  }

  changeQty(index: number, delta: number): void {
    const cur = [...this.lines()];
    cur[index].qty += delta;
    if (cur[index].qty <= 0) cur.splice(index, 1);
    this.lines.set(cur);
  }

  saveAndPrintKot(): void {
    if (this.lines().length === 0) return;
    const saved = this.rest.saveOrder({
      orderType: this.orderType,
      tableNo: this.orderType === 'dine-in' ? Number(this.tableNo) : undefined,
      customerName: this.customerName || 'Walk-in',
      items: this.lines(),
      kitchenStatus: 'pending',
      status: 'open',
      totalAmount: this.totalAmount()
    }, this.editingOrderId);

    this.editingOrderId = saved.id;
    this.notify.success('KOT Sent', `Order ${saved.orderNo} sent to Kitchen.`);
    this.printDoc(saved, 'kot');
  }

  settleAndPrintBill(): void {
    if (this.lines().length === 0) return;
    const saved = this.rest.saveOrder({
      orderType: this.orderType,
      tableNo: this.orderType === 'dine-in' ? Number(this.tableNo) : undefined,
      customerName: this.customerName || 'Walk-in',
      items: this.lines(),
      kitchenStatus: 'served',
      status: 'open',
      totalAmount: this.totalAmount()
    }, this.editingOrderId);

    const paid = this.rest.settleOrder(saved.id, this.paymentMode) || saved;
    this.notify.success('Bill Settled', `Order ${paid.orderNo} paid via ${this.paymentMode.toUpperCase()}.`);
    this.printDoc(paid, 'bill');

    this.editingOrderId = undefined;
    this.lines.set([]);
    this.customerName = 'Walk-in';
    this.router.navigate(['/restaurant/tables']);
  }

  private printDoc(ord: RestaurantOrder, mode: 'kot' | 'bill'): void {
    const rows = ord.items.map((it, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${it.name}</td>
        <td style="text-align:right">${it.qty}</td>
        ${mode === 'bill' ? `<td style="text-align:right">₹${it.price}</td><td style="text-align:right">₹${(it.qty * it.price).toLocaleString('en-IN')}</td>` : ''}
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${mode === 'kot' ? 'KOT' : 'Bill'} ${ord.orderNo}</title>
        <style>
          @page { size: ${mode === 'bill' ? 'A4 portrait' : '80mm auto'}; margin: 12mm; }
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 14px; }
          .title { font-size: 18px; font-weight: 800; text-align: center; margin-bottom: 6px; }
          .meta { font-size: 13px; margin-bottom: 12px; border-bottom: 1px dashed #333; padding-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th, td { padding: 7px 6px; border-bottom: 1px solid #e2e8f0; text-align: left; }
          .total { font-size: 16px; font-weight: 800; text-align: right; margin-top: 12px; }
        </style>
      </head>
      <body>
        <div class="title">${mode === 'kot' ? 'KITCHEN ORDER TICKET (KOT)' : this.shopName() + ' — BILL'}</div>
        <div class="meta">
          <b>Order:</b> ${ord.orderNo} &nbsp;|&nbsp; <b>Date:</b> ${ord.date} ${ord.createdAt}<br>
          <b>Type:</b> ${ord.orderType.toUpperCase()} ${ord.tableNo ? '(Table ' + ord.tableNo + ')' : ''} &nbsp;|&nbsp; <b>Guest:</b> ${ord.customerName || 'Walk-in'}
        </div>
        <table>
          <thead><tr><th>#</th><th>Dish</th><th style="text-align:right">Qty</th>${mode === 'bill' ? '<th style="text-align:right">Rate</th><th style="text-align:right">Amt</th>' : ''}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${mode === 'bill' ? `<div class="total">Total Amount: ₹${ord.totalAmount.toLocaleString('en-IN')} (${(ord.paymentMode || 'cash').toUpperCase()})</div>` : ''}
      </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }, 200);
    }
  }
}
