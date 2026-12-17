import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-shop-stock',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Stock Add & Check</h1>
          <p class="shop-subtitle">See how much stock you have and quickly add or reduce quantity.</p>
        </div>
        <button (click)="openQuickModal(null, 1)" class="btn-shop-primary">+ Add Stock</button>
      </div>

      <!-- Search & Filter -->
      <div class="filter-bar">
        <input
          type="text"
          [(ngModel)]="searchText"
          (ngModelChange)="searchSignal.set($event)"
          placeholder="Search product name or SKU..."
          class="shop-input search-field" />

        <label class="checkbox-pill">
          <input type="checkbox" [ngModel]="lowOnly()" (ngModelChange)="lowOnly.set($event)" />
          <span>Show Low Stock Only</span>
        </label>
      </div>

      <!-- Stock Table -->
      <div class="shop-card">
        <table class="shop-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Category</th>
              <th class="text-right">Selling Price</th>
              <th class="text-right">Current Stock</th>
              <th>Status</th>
              <th class="text-right">Quick Action</th>
            </tr>
          </thead>
          <tbody>
            @for (item of filteredProducts(); track item.id) {
              <tr>
                <td>
                  <div class="font-semibold">{{ item.name }}</div>
                  <div class="sub-code">{{ item.sku }}</div>
                </td>
                <td>{{ item.categoryName || 'General' }}</td>
                <td class="text-right">₹{{ (item.sellingPrice || 0).toLocaleString('en-IN') }}</td>
                <td class="text-right font-bold" [class.text-rose]="isLow(item)">
                  {{ item.totalStockQuantity || 0 }} {{ item.unitOfMeasureCode || 'PCS' }}
                </td>
                <td>
                  @if ((item.totalStockQuantity || 0) <= 0) {
                    <span class="status-pill pill-out">Out of Stock</span>
                  } @else if (isLow(item)) {
                    <span class="status-pill pill-low">Low Stock</span>
                  } @else {
                    <span class="status-pill pill-ok">In Stock</span>
                  }
                </td>
                <td class="text-right">
                  <div class="row-actions">
                    <button (click)="openQuickModal(item, 1)" class="btn-mini btn-add">+ Add</button>
                    <button (click)="openQuickModal(item, 2)" class="btn-mini btn-sub">- Reduce</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="empty-cell">No products found. Add products in "All Masters" first.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Simple Stock Add / Reduce Modal -->
      @if (showModal()) {
        <div class="modal-backdrop" (click)="closeModal()">
          <div class="modal-box" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <h3>{{ form.type === 1 ? 'Add Stock' : 'Reduce Stock' }}</h3>
              <button (click)="closeModal()" class="close-btn">&times;</button>
            </div>

            <div class="modal-body">
              <div class="form-group">
                <label>Select Product</label>
                <select [(ngModel)]="form.productId" class="shop-input">
                  <option value="">-- Choose Product --</option>
                  @for (p of products(); track p.id) {
                    <option [value]="p.id">{{ p.name }} (Current: {{ p.totalStockQuantity || 0 }})</option>
                  }
                </select>
              </div>

              <div class="form-group">
                <label>Type</label>
                <div class="type-toggle">
                  <button type="button" (click)="form.type = 1" [class.active-add]="form.type === 1" class="toggle-btn">
                    + Add Stock
                  </button>
                  <button type="button" (click)="form.type = 2" [class.active-sub]="form.type === 2" class="toggle-btn">
                    - Reduce Stock
                  </button>
                </div>
              </div>

              <div class="form-group">
                <label>Quantity</label>
                <input type="number" min="1" [(ngModel)]="form.quantity" class="shop-input" placeholder="Enter quantity" />
              </div>

              <div class="form-group">
                <label>Note / Reason (Optional)</label>
                <input type="text" [(ngModel)]="form.reason" class="shop-input" placeholder="e.g. New stock arrived / Damaged" />
              </div>
            </div>

            <div class="modal-foot">
              <button (click)="closeModal()" class="btn-shop-outline">Cancel</button>
              <button (click)="saveStock()" [disabled]="saving()" class="btn-shop-primary">
                {{ saving() ? 'Saving...' : 'Save Stock' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .btn-shop-primary { background: #2563eb; color: #fff; padding: 0.65rem 1.2rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; border: none; cursor: pointer; }
    .btn-shop-primary:hover { background: #1d4ed8; }
    .btn-shop-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-shop-outline { background: #fff; color: #0f172a; padding: 0.6rem 1.1rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; border: 1px solid #cbd5e1; cursor: pointer; }

    .filter-bar { display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; background: #fff; padding: 0.9rem 1rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .shop-input { width: 100%; padding: 0.6rem 0.85rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }
    .search-field { max-width: 360px; }
    .checkbox-pill { display: flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; font-weight: 600; color: #334155; cursor: pointer; }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1rem; overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .shop-table th { text-align: left; padding: 0.75rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.8rem 0.75rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; vertical-align: middle; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .font-bold { font-weight: 700; }
    .sub-code { font-size: 0.75rem; color: #94a3b8; }
    .text-rose { color: #dc2626; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }

    .status-pill { padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .pill-ok { background: #dcfce7; color: #15803d; }
    .pill-low { background: #fef3c7; color: #b45309; }
    .pill-out { background: #fee2e2; color: #b91c1c; }

    .row-actions { display: inline-flex; gap: 0.45rem; }
    .btn-mini { padding: 0.35rem 0.75rem; border-radius: 7px; font-size: 0.8rem; font-weight: 600; border: 1px solid transparent; cursor: pointer; }
    .btn-add { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .btn-add:hover { background: #dbeafe; }
    .btn-sub { background: #fef2f2; color: #b91c1c; border-color: #fecaca; }
    .btn-sub:hover { background: #fee2e2; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 440px; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2); overflow: hidden; }
    .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; }
    .modal-head h3 { margin: 0; font-size: 1.1rem; font-weight: 700; color: #0f172a; }
    .close-btn { background: none; border: none; font-size: 1.5rem; color: #64748b; cursor: pointer; line-height: 1; }
    .modal-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; }
    .form-group label { font-size: 0.85rem; font-weight: 600; color: #334155; }
    .type-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .toggle-btn { padding: 0.55rem; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 600; cursor: pointer; color: #475569; }
    .active-add { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }
    .active-sub { background: #fef2f2; border-color: #dc2626; color: #b91c1c; }
    .modal-foot { padding: 1rem 1.25rem; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 0.75rem; background: #f8fafc; }
  `]
})
export class ShopStockComponent implements OnInit {
  private api = inject(ApiService);
  private notify = inject(NotificationService);

  products = signal<any[]>([]);
  defaultWarehouseId = signal<string>('');
  searchText = '';
  searchSignal = signal('');
  lowOnly = signal(false);
  showModal = signal(false);
  saving = signal(false);

  form = {
    productId: '',
    type: 1, // 1 = Inward, 2 = Outward
    quantity: 10,
    reason: 'Manual Stock Update'
  };

  filteredProducts = computed(() => {
    const q = this.searchSignal().trim().toLowerCase();
    const onlyLow = this.lowOnly();
    return this.products().filter(p => {
      const matchText = !q || (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
      const matchLow = !onlyLow || this.isLow(p);
      return matchText && matchLow;
    });
  });

  ngOnInit(): void {
    this.loadProducts();
    this.loadWarehouse();
  }

  loadProducts(): void {
    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.products.set(items);
      },
      error: () => {}
    });
  }

  loadWarehouse(): void {
    this.api.get<any[]>('warehouses').subscribe({
      next: (res) => {
        const list = res.data || [];
        const def = list.find((w: any) => w.isDefault) || list[0];
        if (def) this.defaultWarehouseId.set(def.id);
      },
      error: () => {}
    });
  }

  isLow(item: any): boolean {
    return (item.totalStockQuantity || 0) <= (item.minStockLevel || 5);
  }

  openQuickModal(item: any | null, type: number): void {
    this.form = {
      productId: item?.id || '',
      type,
      quantity: 1,
      reason: type === 1 ? 'New Stock Added' : 'Stock Reduced'
    };
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  saveStock(): void {
    if (!this.form.productId || this.form.quantity <= 0) {
      this.notify.warning('Check Input', 'Please select a product and enter quantity > 0.');
      return;
    }
    if (!this.defaultWarehouseId()) {
      this.notify.error('No Warehouse', 'Default shop location not found.');
      return;
    }

    this.saving.set(true);
    const payload = {
      productId: this.form.productId,
      warehouseId: this.defaultWarehouseId(),
      type: this.form.type,
      quantity: Number(this.form.quantity),
      reason: this.form.reason || 'Manual Stock Update'
    };

    this.api.post('inventory/adjust-stock', payload).subscribe({
      next: () => {
        this.notify.success('Stock Updated', 'Your shop stock has been updated.');
        this.saving.set(false);
        this.showModal.set(false);
        this.loadProducts();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Update Failed', err?.error?.message || 'Could not update stock.');
      }
    });
  }
}
