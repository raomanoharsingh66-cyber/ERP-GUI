import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RestaurantService } from '../../core/services/restaurant.service';

@Component({
  selector: 'app-restaurant-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Restaurant Reports</h1>
          <p class="shop-subtitle">Filter daily orders by date &amp; type and download to Excel.</p>
        </div>
      </div>

      <div class="shop-card">
        <div class="filter-row">
          <div class="filter-field">
            <label>From Date</label>
            <input type="date" [(ngModel)]="fromInput" class="shop-input" />
          </div>
          <div class="filter-field">
            <label>To Date</label>
            <input type="date" [(ngModel)]="toInput" class="shop-input" />
          </div>
          <div class="filter-field">
            <label>Order Type</label>
            <select [(ngModel)]="typeInput" class="shop-input">
              <option value="all">All Types</option>
              <option value="dine-in">Dine-In</option>
              <option value="takeaway">Takeaway</option>
              <option value="delivery">Delivery</option>
            </select>
          </div>
          <div class="filter-actions">
            <button (click)="search()" class="btn-search">🔍 Search</button>
            <button (click)="reset()" class="btn-outline">Reset</button>
            @if (searched()) {
              <button (click)="downloadExcel()" class="btn-excel">⬇ Download Excel</button>
            }
          </div>
        </div>

        @if (!searched()) {
          <div class="prompt-box">Select filters above and click <strong>Search</strong> to view Restaurant Sales Report.</div>
        } @else {
          <div class="mini-totals">
            <span>Orders: <strong>{{ filteredOrders().length }}</strong></span>
            <span>Total Sales: <strong class="text-green">₹{{ totalSales().toLocaleString('en-IN') }}</strong></span>
          </div>

          <div class="table-wrap">
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Order No</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Table / Guest</th>
                  <th>Payment</th>
                  <th class="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                @for (o of filteredOrders(); track o.id) {
                  <tr>
                    <td class="font-semibold">{{ o.orderNo }}</td>
                    <td>{{ o.date }} {{ o.createdAt }}</td>
                    <td>{{ o.orderType | uppercase }}</td>
                    <td>{{ o.tableNo ? 'Table ' + o.tableNo : (o.customerName || 'Walk-in') }}</td>
                    <td>{{ (o.paymentMode || 'cash') | uppercase }}</td>
                    <td class="text-right font-semibold">₹{{ o.totalAmount.toLocaleString('en-IN') }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="6" class="empty-cell">No settled orders match your filter.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; }

    .filter-row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; background: #f8fafc; padding: 0.9rem; border-radius: 10px; border: 1px solid #e2e8f0; }
    .filter-field { display: flex; flex-direction: column; gap: 0.3rem; min-width: 160px; flex: 1; }
    .filter-field label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .shop-input { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .filter-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .btn-search { background: #ea580c; color: #fff; padding: 0.58rem 1.15rem; border-radius: 9px; font-weight: 600; border: none; cursor: pointer; }
    .btn-outline { background: #fff; color: #0f172a; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; border: 1px solid #cbd5e1; cursor: pointer; }
    .btn-excel { background: #15803d; color: #fff; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; border: none; cursor: pointer; }

    .prompt-box { text-align: center; padding: 2rem; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; color: #475569; }
    .mini-totals { display: flex; gap: 1.5rem; font-size: 0.95rem; }
    .text-green { color: #15803d; }
    .table-wrap { overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.65rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }
  `]
})
export class RestaurantReportsComponent {
  private rest = inject(RestaurantService);
  private readonly todayStr = new Date().toLocaleDateString('en-CA');

  fromInput = this.todayStr;
  toInput = this.todayStr;
  typeInput = 'all';

  searched = signal(false);
  from = signal(this.todayStr);
  to = signal(this.todayStr);
  type = signal('all');

  filteredOrders = computed(() => {
    if (!this.searched()) return [];
    const f = this.from();
    const t = this.to();
    const ty = this.type();
    return this.rest.paidOrders().filter(o => {
      if (f && o.date < f) return false;
      if (t && o.date > t) return false;
      if (ty !== 'all' && o.orderType !== ty) return false;
      return true;
    });
  });

  totalSales = computed(() => this.filteredOrders().reduce((s, o) => s + o.totalAmount, 0));

  search(): void {
    this.from.set(this.fromInput);
    this.to.set(this.toInput);
    this.type.set(this.typeInput);
    this.searched.set(true);
  }

  reset(): void {
    this.fromInput = this.todayStr;
    this.toInput = this.todayStr;
    this.typeInput = 'all';
    this.searched.set(false);
  }

  downloadExcel(): void {
    const headers = ['Order No', 'Date', 'Time', 'Type', 'Table/Guest', 'Payment', 'Total Amount'];
    const rows = this.filteredOrders().map(o => [
      o.orderNo,
      o.date,
      o.createdAt,
      o.orderType,
      o.tableNo ? `Table ${o.tableNo}` : (o.customerName || 'Walk-in'),
      o.paymentMode || 'cash',
      o.totalAmount
    ]);
    const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Restaurant_Sales_Report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
