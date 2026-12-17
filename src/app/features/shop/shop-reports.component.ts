import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SalesService } from '../../core/services/sales.service';
import { PurchasesService } from '../../core/services/purchases.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-shop-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Simple Shop Reports</h1>
          <p class="shop-subtitle">Easy summary of your total sales, purchases, and stock value.</p>
        </div>
        <button (click)="printReport()" class="btn-shop-outline">Print Report</button>
      </div>

      <div class="summary-grid">
        <div class="summary-card">
          <span class="card-label">Total Sales</span>
          <span class="card-value text-blue">₹{{ totalSales().toLocaleString('en-IN') }}</span>
        </div>
        <div class="summary-card">
          <span class="card-label">Total Purchases</span>
          <span class="card-value text-purple">₹{{ totalPurchases().toLocaleString('en-IN') }}</span>
        </div>
        <div class="summary-card">
          <span class="card-label">Customer Dues</span>
          <span class="card-value text-rose">₹{{ customerDues().toLocaleString('en-IN') }}</span>
        </div>
        <div class="summary-card">
          <span class="card-label">Stock Value (At Cost)</span>
          <span class="card-value text-green">₹{{ stockValue().toLocaleString('en-IN') }}</span>
        </div>
      </div>

      <div class="shop-card">
        <h3 class="card-title">Stock Valuation Summary</h3>
        <table class="shop-table">
          <thead>
            <tr>
              <th>Product</th>
              <th class="text-right">Qty in Stock</th>
              <th class="text-right">Cost Price</th>
              <th class="text-right">Selling Price</th>
              <th class="text-right">Stock Value</th>
            </tr>
          </thead>
          <tbody>
            @for (p of products(); track p.id) {
              <tr>
                <td class="font-semibold">{{ p.name }}</td>
                <td class="text-right">{{ p.totalStockQuantity || 0 }}</td>
                <td class="text-right">₹{{ (p.purchasePrice || 0).toLocaleString('en-IN') }}</td>
                <td class="text-right">₹{{ (p.sellingPrice || 0).toLocaleString('en-IN') }}</td>
                <td class="text-right font-semibold">
                  ₹{{ ((p.totalStockQuantity || 0) * (p.purchasePrice || 0)).toLocaleString('en-IN') }}
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="empty-cell">No products found.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .btn-shop-outline { background: #fff; color: #0f172a; padding: 0.6rem 1.1rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; border: 1px solid #cbd5e1; cursor: pointer; }

    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
    .summary-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 0.35rem; }
    .card-label { font-size: 0.85rem; color: #64748b; font-weight: 600; }
    .card-value { font-size: 1.65rem; font-weight: 700; }
    .text-blue { color: #2563eb; }
    .text-purple { color: #7c3aed; }
    .text-rose { color: #dc2626; }
    .text-green { color: #16a34a; }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.65rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }
  `]
})
export class ShopReportsComponent implements OnInit {
  private salesService = inject(SalesService);
  private purchasesService = inject(PurchasesService);
  private api = inject(ApiService);

  totalSales = signal(0);
  customerDues = signal(0);
  totalPurchases = signal(0);
  stockValue = signal(0);
  products = signal<any[]>([]);

  ngOnInit(): void {
    this.salesService.getSummary().subscribe({
      next: (res) => {
        if (res.data) {
          this.totalSales.set(res.data.totalSales || 0);
          this.customerDues.set(res.data.totalOutstanding || 0);
        }
      }
    });

    this.purchasesService.getSummary().subscribe({
      next: (res) => {
        if (res.data) {
          this.totalPurchases.set(res.data.totalPurchases || 0);
        }
      }
    });

    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) {
          this.products.set(items);
          const val = items.reduce((s: number, p: any) => s + (p.totalStockQuantity || 0) * (p.purchasePrice || 0), 0);
          this.stockValue.set(val);
        }
      }
    });
  }

  printReport(): void {
    window.print();
  }
}
