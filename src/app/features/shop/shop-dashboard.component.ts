import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { SalesService } from '../../core/services/sales.service';

@Component({
  selector: 'app-shop-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="shop-page">
      <!-- Welcome Header -->
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Welcome to Your Shop</h1>
          <p class="shop-subtitle">Simple daily overview of your sales, stock, and pending payments.</p>
        </div>
        <div class="quick-actions-top">
          <a routerLink="/shop/sales" class="btn-shop-primary">+ New Sale Bill</a>
          <a routerLink="/shop/stock" class="btn-shop-outline">+ Add Stock</a>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="summary-grid">
        <div class="summary-card card-teal">
          <span class="card-label">Today's Sales</span>
          <span class="card-value">₹{{ todaySales().toLocaleString('en-IN') }}</span>
          <span class="card-hint">{{ todayBillsCount() }} bills today</span>
        </div>

        <div class="summary-card card-blue">
          <span class="card-label">Total Sales</span>
          <span class="card-value">₹{{ totalSales().toLocaleString('en-IN') }}</span>
          <span class="card-hint">{{ totalInvoicesCount() }} bills created</span>
        </div>

        <div class="summary-card card-green">
          <span class="card-label">Total Products</span>
          <span class="card-value">{{ totalProducts() }}</span>
          <span class="card-hint">{{ totalStockQty() }} total units in shop</span>
        </div>

        <div class="summary-card card-amber">
          <span class="card-label">Low Stock Items</span>
          <span class="card-value">{{ lowStockItems().length }}</span>
          <span class="card-hint">Need to restock soon</span>
        </div>

        <div class="summary-card card-rose">
          <span class="card-label">Pending Customer Dues</span>
          <span class="card-value">₹{{ pendingDues().toLocaleString('en-IN') }}</span>
          <span class="card-hint">To collect from customers</span>
        </div>
      </div>

      <!-- Big Easy Shortcuts -->
      <div class="section-block">
        <h2 class="section-title">What do you want to do?</h2>
        <div class="shortcut-grid">
          <a routerLink="/shop/sales" class="shortcut-card">
            <div class="shortcut-icon bg-blue">🧾</div>
            <div>
              <div class="shortcut-name">Make Sale Bill</div>
              <div class="shortcut-desc">Create bill & print receipt for customer</div>
            </div>
          </a>

          <a routerLink="/shop/stock" class="shortcut-card">
            <div class="shortcut-icon bg-green">📦</div>
            <div>
              <div class="shortcut-name">Add / Check Stock</div>
              <div class="shortcut-desc">Quickly add new stock or check quantity</div>
            </div>
          </a>

          <a routerLink="/shop/purchase" class="shortcut-card">
            <div class="shortcut-icon bg-purple">🛒</div>
            <div>
              <div class="shortcut-name">Purchase Entry</div>
              <div class="shortcut-desc">Enter supplier purchase bill & add stock</div>
            </div>
          </a>

          <a routerLink="/shop/masters" class="shortcut-card">
            <div class="shortcut-icon bg-amber">📋</div>
            <div>
              <div class="shortcut-name">Master All</div>
              <div class="shortcut-desc">Add Products, Categories, Customers, Suppliers</div>
            </div>
          </a>
        </div>
      </div>

      <!-- Two Columns: Recent Sales & Low Stock -->
      <div class="two-col-grid">
        <div class="shop-card">
          <div class="card-head">
            <h3>Recent Sales Bills</h3>
            <a routerLink="/shop/sales" class="link-blue">View All &rarr;</a>
          </div>
          @if (recentBills().length === 0) {
            <p class="empty-msg">No sales bills yet. Click "Make Sale Bill" to create your first bill.</p>
          } @else {
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Bill No</th>
                  <th>Customer</th>
                  <th class="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                @for (bill of recentBills(); track bill.id) {
                  <tr>
                    <td class="font-medium">{{ bill.invoiceNumber }}</td>
                    <td>{{ bill.customerName || 'Walk-in' }}</td>
                    <td class="text-right font-semibold">₹{{ (bill.totalAmount || 0).toLocaleString('en-IN') }}</td>
                    <td>
                      <span class="status-pill" [class.pill-paid]="bill.balanceAmount <= 0" [class.pill-due]="bill.balanceAmount > 0">
                        {{ bill.balanceAmount <= 0 ? 'Paid' : 'Due' }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>

        <div class="shop-card">
          <div class="card-head">
            <h3>Low Stock Alert</h3>
            <a routerLink="/shop/stock" class="link-blue">Add Stock &rarr;</a>
          </div>
          @if (lowStockItems().length === 0) {
            <p class="empty-msg">All items have enough stock.</p>
          } @else {
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th class="text-right">In Stock</th>
                  <th class="text-right">Min</th>
                </tr>
              </thead>
              <tbody>
                @for (item of lowStockItems().slice(0, 6); track item.id) {
                  <tr>
                    <td class="font-medium">{{ item.name }}</td>
                    <td class="text-right text-rose font-semibold">{{ item.totalStockQuantity }}</td>
                    <td class="text-right text-muted">{{ item.minStockLevel }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.5rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.6rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .quick-actions-top { display: flex; gap: 0.75rem; }
    .btn-shop-primary { background: #2563eb; color: #fff; padding: 0.65rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: none; cursor: pointer; }
    .btn-shop-primary:hover { background: #1d4ed8; }
    .btn-shop-outline { background: #fff; color: #0f172a; padding: 0.65rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid #cbd5e1; cursor: pointer; }
    .btn-shop-outline:hover { background: #f8fafc; }

    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
    .summary-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 0.35rem; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); border-left: 4px solid #2563eb; }
    .card-blue { border-left-color: #2563eb; }
    .card-teal { border-left-color: #0d9488; }
    .card-green { border-left-color: #10b981; }
    .card-amber { border-left-color: #f59e0b; }
    .card-rose { border-left-color: #ef4444; }
    .card-label { font-size: 0.85rem; color: #64748b; font-weight: 600; }
    .card-value { font-size: 1.75rem; font-weight: 700; color: #0f172a; }
    .card-hint { font-size: 0.8rem; color: #94a3b8; }

    .section-title { font-size: 1.05rem; font-weight: 700; color: #0f172a; margin: 0 0 0.75rem; }
    .shortcut-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }
    .shortcut-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.1rem; display: flex; align-items: center; gap: 0.9rem; text-decoration: none; color: inherit; transition: all 0.15s ease; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); }
    .shortcut-card:hover { border-color: #2563eb; transform: translateY(-2px); box-shadow: 0 6px 16px rgba(37, 99, 235, 0.1); }
    .shortcut-icon { width: 46px; height: 46px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0; }
    .bg-blue { background: #dbeafe; }
    .bg-green { background: #dcfce7; }
    .bg-purple { background: #f3e8ff; }
    .bg-amber { background: #fef3c7; }
    .shortcut-name { font-weight: 700; color: #0f172a; font-size: 0.95rem; }
    .shortcut-desc { font-size: 0.8rem; color: #64748b; margin-top: 0.15rem; }

    .two-col-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 1.25rem; }
    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .card-head h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
    .link-blue { font-size: 0.85rem; font-weight: 600; color: #2563eb; text-decoration: none; }
    .empty-msg { color: #64748b; font-size: 0.875rem; padding: 1rem 0; }

    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-medium { font-weight: 500; }
    .font-semibold { font-weight: 600; }
    .text-rose { color: #dc2626; }
    .text-muted { color: #64748b; }
    .status-pill { padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .pill-paid { background: #dcfce7; color: #15803d; }
    .pill-due { background: #fee2e2; color: #b91c1c; }
  `]
})
export class ShopDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private salesService = inject(SalesService);

  todaySales = signal(0);
  todayBillsCount = signal(0);
  totalSales = signal(0);
  totalInvoicesCount = signal(0);
  pendingDues = signal(0);
  totalProducts = signal(0);
  totalStockQty = signal(0);
  lowStockItems = signal<any[]>([]);
  recentBills = signal<any[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.salesService.getSummary().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.totalSales.set(res.data.totalSales || 0);
          this.totalInvoicesCount.set(res.data.totalInvoicesCount || 0);
          this.pendingDues.set(res.data.totalOutstanding || 0);
        }
      },
      error: () => {}
    });

    this.salesService.getInvoices(undefined, undefined, 1, 200).subscribe({
      next: (res) => {
        if (res.success && res.data?.items) {
          const items = res.data.items;
          this.recentBills.set(items.slice(0, 5));
          const today = new Date().toLocaleDateString('en-CA');
          const todays = items.filter((inv: any) => (inv.invoiceDate || '').slice(0, 10) === today);
          this.todayBillsCount.set(todays.length);
          this.todaySales.set(todays.reduce((sum: number, inv: any) => sum + (inv.totalAmount || 0), 0));
        }
      },
      error: () => {}
    });

    this.api.get<any>('products', { pageSize: 200 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) {
          this.totalProducts.set(items.length);
          this.totalStockQty.set(items.reduce((sum: number, p: any) => sum + (p.totalStockQuantity || 0), 0));
          this.lowStockItems.set(items.filter((p: any) => (p.totalStockQuantity || 0) <= (p.minStockLevel || 5)));
        }
      },
      error: () => {}
    });
  }
}
