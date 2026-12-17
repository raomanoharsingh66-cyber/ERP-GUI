import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { PurchasesService } from '../../core/services/purchases.service';
import { NotificationService } from '../../core/services/notification.service';

interface PurchaseLine {
  productId: string;
  name: string;
  qty: number;
  unitPrice: number;
}

@Component({
  selector: 'app-shop-purchase',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Purchase Entry</h1>
          <p class="shop-subtitle">Enter stock bought from suppliers—automatically adds to your shop stock.</p>
        </div>
        <div class="tab-pills">
          <button (click)="activeTab.set('new')" [class.tab-active]="activeTab() === 'new'" class="tab-btn">
            + New Purchase
          </button>
          <button (click)="activeTab.set('history')" [class.tab-active]="activeTab() === 'history'" class="tab-btn">
            Purchase History ({{ bills().length }})
          </button>
        </div>
      </div>

      @if (activeTab() === 'new') {
        <div class="purchase-grid">
          <div class="shop-card">
            <h3 class="card-title">1. Supplier & Bill Info</h3>
            <div class="form-row">
              <div class="form-group">
                <label>Supplier</label>
                <select [(ngModel)]="supplierId" class="shop-input">
                  <option value="">-- Select Supplier --</option>
                  @for (s of suppliers(); track s.id) {
                    <option [value]="s.id">{{ s.name }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Supplier Bill No (Optional)</label>
                <input type="text" [(ngModel)]="vendorInvoiceNo" placeholder="e.g. SUP-104" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Date</label>
                <input type="date" [(ngModel)]="billDate" class="shop-input" />
              </div>
            </div>

            <h3 class="card-title mt-4">2. Add Purchased Items</h3>
            <div class="add-item-bar">
              <select [(ngModel)]="selectedProductId" (ngModelChange)="onProductPick($event)" class="shop-input">
                <option value="">-- Choose Product --</option>
                @for (p of products(); track p.id) {
                  <option [value]="p.id">{{ p.name }} (Stock: {{ p.totalStockQuantity || 0 }})</option>
                }
              </select>
              <input type="number" min="1" [(ngModel)]="itemQty" placeholder="Qty" class="shop-input qty-box" />
              <input type="number" min="0" [(ngModel)]="itemRate" placeholder="Rate ₹" class="shop-input qty-box" />
              <button type="button" (click)="addLine()" class="btn-add-line">+ Add</button>
            </div>

            @if (lines().length > 0) {
              <table class="shop-table mt-3">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th class="text-right">Qty</th>
                    <th class="text-right">Purchase Rate</th>
                    <th class="text-right">Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (line of lines(); track line.productId; let i = $index) {
                    <tr>
                      <td class="font-medium">{{ line.name }}</td>
                      <td class="text-right">{{ line.qty }}</td>
                      <td class="text-right">₹{{ line.unitPrice.toLocaleString('en-IN') }}</td>
                      <td class="text-right font-semibold">₹{{ (line.qty * line.unitPrice).toLocaleString('en-IN') }}</td>
                      <td class="text-right">
                        <button type="button" (click)="removeLine(i)" class="del-btn">&times;</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            } @else {
              <div class="empty-bill mt-3">Select a product, enter quantity & rate, and click "+ Add".</div>
            }
          </div>

          <div class="shop-card summary-panel">
            <h3 class="card-title">Purchase Summary</h3>
            <div class="bill-totals">
              <div class="total-row">
                <span>Total Items</span>
                <span>{{ totalQty() }}</span>
              </div>
              <div class="total-row grand">
                <span>Total Amount</span>
                <span>₹{{ totalAmount().toLocaleString('en-IN') }}</span>
              </div>
            </div>

            <div class="form-group">
              <label>Notes (Optional)</label>
              <input type="text" [(ngModel)]="notes" placeholder="Any purchase note..." class="shop-input" />
            </div>

            <button
              type="button"
              (click)="savePurchase()"
              [disabled]="saving() || lines().length === 0 || !supplierId"
              class="btn-save">
              {{ saving() ? 'Saving...' : 'Save Purchase & Add Stock' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="shop-card">
          <table class="shop-table">
            <thead>
              <tr>
                <th>Bill No</th>
                <th>Date</th>
                <th>Supplier</th>
                <th class="text-right">Total</th>
                <th class="text-right">Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (b of bills(); track b.id) {
                <tr>
                  <td class="font-semibold">{{ b.billNumber }}</td>
                  <td>{{ b.billDate | date:'dd MMM yyyy' }}</td>
                  <td>{{ b.supplierName }}</td>
                  <td class="text-right font-semibold">₹{{ (b.totalAmount || 0).toLocaleString('en-IN') }}</td>
                  <td class="text-right">{{ (b.balanceAmount || 0).toLocaleString('en-IN') }}</td>
                  <td>
                    <span class="status-pill" [class.pill-paid]="b.balanceAmount <= 0" [class.pill-due]="b.balanceAmount > 0">
                      {{ b.balanceAmount <= 0 ? 'Paid' : 'Pending' }}
                    </span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">No purchase bills recorded yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }

    .tab-pills { display: flex; gap: 0.5rem; background: #e2e8f0; padding: 0.3rem; border-radius: 10px; }
    .tab-btn { padding: 0.5rem 1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-active { background: #fff; color: #1d4ed8; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .purchase-grid { display: grid; grid-template-columns: 1.7fr 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .purchase-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.75rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1.25rem; }

    .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.75rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; }
    .form-group label { font-size: 0.85rem; font-weight: 600; color: #334155; }
    .shop-input { width: 100%; padding: 0.6rem 0.85rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }

    .add-item-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .add-item-bar select { flex: 2; min-width: 180px; }
    .qty-box { width: 100px; }
    .btn-add-line { padding: 0.6rem 1rem; border-radius: 8px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }

    .empty-bill { text-align: center; padding: 1.75rem; color: #64748b; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1; font-size: 0.9rem; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.65rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-medium { font-weight: 500; }
    .font-semibold { font-weight: 600; }
    .del-btn { background: none; border: none; color: #dc2626; font-size: 1.25rem; cursor: pointer; line-height: 1; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }

    .summary-panel { display: flex; flex-direction: column; gap: 1rem; }
    .bill-totals { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 0.85rem 0; display: flex; flex-direction: column; gap: 0.4rem; }
    .total-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #475569; }
    .total-row.grand { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-top: 0.25rem; }
    .btn-save { width: 100%; padding: 0.85rem; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 700; font-size: 0.95rem; cursor: pointer; }
    .btn-save:hover { background: #1d4ed8; }
    .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }

    .status-pill { padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .pill-paid { background: #dcfce7; color: #15803d; }
    .pill-due { background: #fef3c7; color: #b45309; }
  `]
})
export class ShopPurchaseComponent implements OnInit {
  private api = inject(ApiService);
  private purchasesService = inject(PurchasesService);
  private notify = inject(NotificationService);

  activeTab = signal<'new' | 'history'>('new');
  suppliers = signal<any[]>([]);
  products = signal<any[]>([]);
  bills = signal<any[]>([]);
  warehouseId = signal<string>('');

  supplierId = '';
  vendorInvoiceNo = '';
  billDate = new Date().toISOString().split('T')[0];
  selectedProductId = '';
  itemQty = 10;
  itemRate = 0;
  notes = '';
  lines = signal<PurchaseLine[]>([]);
  saving = signal(false);

  totalQty = computed(() => this.lines().reduce((s, l) => s + Number(l.qty || 0), 0));
  totalAmount = computed(() => this.lines().reduce((s, l) => s + Number(l.qty || 0) * Number(l.unitPrice || 0), 0));

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.purchasesService.getSuppliers(undefined, true, 1, 200).subscribe({
      next: (res) => {
        const list = res.data?.items || [];
        this.suppliers.set(list);
        if (list.length > 0 && !this.supplierId) this.supplierId = list[0].id;
      }
    });

    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.products.set(items);
      }
    });

    this.api.get<any[]>('warehouses').subscribe({
      next: (res) => {
        const list = res.data || [];
        const def = list.find((w: any) => w.isDefault) || list[0];
        if (def) this.warehouseId.set(def.id);
      }
    });

    this.loadBills();
  }

  loadBills(): void {
    this.purchasesService.getBills(undefined, undefined, 1, 30).subscribe({
      next: (res) => {
        if (res.data?.items) this.bills.set(res.data.items);
      }
    });
  }

  onProductPick(id: string): void {
    const p = this.products().find(x => x.id === id);
    if (p) {
      this.itemRate = Number(p.purchasePrice || p.sellingPrice || 0);
    }
  }

  addLine(): void {
    const p = this.products().find(x => x.id === this.selectedProductId);
    if (!p || this.itemQty <= 0) {
      this.notify.warning('Check Item', 'Select a product and enter quantity > 0.');
      return;
    }

    const current = [...this.lines()];
    const existing = current.find(l => l.productId === p.id);
    if (existing) {
      existing.qty += Number(this.itemQty);
      existing.unitPrice = Number(this.itemRate);
    } else {
      current.push({
        productId: p.id,
        name: p.name,
        qty: Number(this.itemQty),
        unitPrice: Number(this.itemRate)
      });
    }
    this.lines.set(current);
    this.selectedProductId = '';
    this.itemQty = 10;
    this.itemRate = 0;
  }

  removeLine(i: number): void {
    const current = [...this.lines()];
    current.splice(i, 1);
    this.lines.set(current);
  }

  savePurchase(): void {
    if (!this.supplierId || this.lines().length === 0 || !this.warehouseId()) return;
    this.saving.set(true);

    const payload = {
      supplierId: this.supplierId,
      warehouseId: this.warehouseId(),
      vendorInvoiceNumber: this.vendorInvoiceNo || undefined,
      billDate: this.billDate,
      dueDate: this.billDate,
      isInterstate: false,
      notes: this.notes || 'Shop Purchase',
      items: this.lines().map(l => ({
        productId: l.productId,
        quantity: Number(l.qty),
        unitPrice: Number(l.unitPrice),
        taxRate: 0
      }))
    };

    this.purchasesService.createBill(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.lines.set([]);
        this.vendorInvoiceNo = '';
        this.notes = '';
        this.notify.success('Purchase Saved', 'Purchase bill saved and stock added.');
        this.loadBills();
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Save Failed', err?.error?.message || 'Could not save purchase.');
      }
    });
  }
}
