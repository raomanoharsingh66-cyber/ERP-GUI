import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { SalesService } from '../../core/services/sales.service';
import { PurchasesService } from '../../core/services/purchases.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-shop-masters',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">All Masters</h1>
          <p class="shop-subtitle">Manage your Products, Categories, Customers, and Suppliers in one simple place.</p>
        </div>
      </div>

      <!-- 4 Simple Master Tabs -->
      <div class="tab-bar">
        <button (click)="tab.set('products')" [class.tab-active]="tab() === 'products'" class="tab-btn">
          📦 Products ({{ products().length }})
        </button>
        <button (click)="tab.set('categories')" [class.tab-active]="tab() === 'categories'" class="tab-btn">
          🏷️ Categories ({{ categories().length }})
        </button>
        <button (click)="tab.set('customers')" [class.tab-active]="tab() === 'customers'" class="tab-btn">
          👥 Customers ({{ customers().length }})
        </button>
        <button (click)="tab.set('suppliers')" [class.tab-active]="tab() === 'suppliers'" class="tab-btn">
          🚚 Suppliers ({{ suppliers().length }})
        </button>
      </div>

      <!-- TAB 1: PRODUCTS -->
      @if (tab() === 'products') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">+ Add New Product</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Product Name *</label>
                <input type="text" [(ngModel)]="productForm.name" placeholder="e.g. Cotton Shirt / Sugar 1kg" class="shop-input" />
              </div>
              <div class="form-row-2">
                <div class="form-group">
                  <label>Code / SKU (Optional)</label>
                  <input type="text" [(ngModel)]="productForm.sku" placeholder="Auto if empty" class="shop-input" />
                </div>
                <div class="form-group">
                  <label>Category</label>
                  <select [(ngModel)]="productForm.categoryId" class="shop-input">
                    @for (c of categories(); track c.id) {
                      <option [value]="c.id">{{ c.name }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="form-row-2">
                <div class="form-group">
                  <label>Purchase Price (₹)</label>
                  <input type="number" min="0" [(ngModel)]="productForm.purchasePrice" class="shop-input" />
                </div>
                <div class="form-group">
                  <label>Selling Price (₹) *</label>
                  <input type="number" min="0" [(ngModel)]="productForm.sellingPrice" class="shop-input" />
                </div>
              </div>
              <div class="form-row-2">
                <div class="form-group">
                  <label>Opening Stock</label>
                  <input type="number" min="0" [(ngModel)]="productForm.initialQuantity" class="shop-input" />
                </div>
                <div class="form-group">
                  <label>Min Stock Alert</label>
                  <input type="number" min="0" [(ngModel)]="productForm.minStockLevel" class="shop-input" />
                </div>
              </div>
              <button (click)="saveProduct()" [disabled]="saving()" class="btn-shop-primary">
                {{ saving() ? 'Saving...' : 'Save Product' }}
              </button>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Product List</h3>
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th class="text-right">Price</th>
                  <th class="text-right">Stock</th>
                </tr>
              </thead>
              <tbody>
                @for (p of products(); track p.id) {
                  <tr>
                    <td>
                      <div class="font-semibold">{{ p.name }}</div>
                      <div class="sub-code">{{ p.sku }}</div>
                    </td>
                    <td>{{ p.categoryName || 'General' }}</td>
                    <td class="text-right font-semibold">₹{{ p.sellingPrice }}</td>
                    <td class="text-right">{{ p.totalStockQuantity || 0 }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="empty-cell">No products yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: CATEGORIES -->
      @if (tab() === 'categories') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">+ Add Category</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Category Name *</label>
                <input type="text" [(ngModel)]="categoryForm.name" placeholder="e.g. Shirts, Grocery, Electronics" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Description (Optional)</label>
                <input type="text" [(ngModel)]="categoryForm.description" placeholder="Short note" class="shop-input" />
              </div>
              <button (click)="saveCategory()" [disabled]="saving()" class="btn-shop-primary">
                {{ saving() ? 'Saving...' : 'Save Category' }}
              </button>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Categories List</h3>
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (c of categories(); track c.id) {
                  <tr>
                    <td class="font-semibold">{{ c.name }}</td>
                    <td class="text-muted">{{ c.description || '-' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="2" class="empty-cell">No categories yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 3: CUSTOMERS -->
      @if (tab() === 'customers') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">{{ editingCustomerId() ? 'Edit Customer' : '+ Add Customer' }}</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Customer Name *</label>
                <input type="text" [(ngModel)]="customerForm.name" placeholder="e.g. Rahul Sharma" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Phone Number</label>
                <input type="text" [(ngModel)]="customerForm.phone" placeholder="10-digit mobile" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Address / City (Optional)</label>
                <input type="text" [(ngModel)]="customerForm.billingAddress" placeholder="Shop / Home address" class="shop-input" />
              </div>
              <div class="btn-row">
                <button (click)="saveCustomer()" [disabled]="saving()" class="btn-shop-primary">
                  {{ saving() ? 'Saving...' : (editingCustomerId() ? 'Update Customer' : 'Save Customer') }}
                </button>
                @if (editingCustomerId()) {
                  <button type="button" (click)="cancelEditCustomer()" class="btn-shop-cancel">Cancel</button>
                }
              </div>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Customers List</h3>
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th class="text-right">Due Balance</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (c of customers(); track c.id) {
                  <tr>
                    <td class="font-semibold">{{ c.name }}</td>
                    <td>{{ c.phone || '-' }}</td>
                    <td class="text-right" [class.text-rose]="c.outstandingBalance > 0">
                      ₹{{ (c.outstandingBalance || 0).toLocaleString('en-IN') }}
                    </td>
                    <td class="text-right">
                      <button type="button" (click)="editCustomer(c)" class="btn-edit-mini">Edit</button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="empty-cell">No customers yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 4: SUPPLIERS -->
      @if (tab() === 'suppliers') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">+ Add Supplier</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Supplier / Party Name *</label>
                <input type="text" [(ngModel)]="supplierForm.name" placeholder="e.g. Mahavir Traders" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Phone Number</label>
                <input type="text" [(ngModel)]="supplierForm.phone" placeholder="10-digit mobile" class="shop-input" />
              </div>
              <div class="form-group">
                <label>City / Address (Optional)</label>
                <input type="text" [(ngModel)]="supplierForm.city" placeholder="City or market" class="shop-input" />
              </div>
              <button (click)="saveSupplier()" [disabled]="saving()" class="btn-shop-primary">
                {{ saving() ? 'Saving...' : 'Save Supplier' }}
              </button>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Suppliers List</h3>
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th class="text-right">Payable</th>
                </tr>
              </thead>
              <tbody>
                @for (s of suppliers(); track s.id) {
                  <tr>
                    <td class="font-semibold">{{ s.name }}</td>
                    <td>{{ s.phone || '-' }}</td>
                    <td class="text-right">₹{{ (s.outstandingPayable || 0).toLocaleString('en-IN') }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="3" class="empty-cell">No suppliers yet.</td></tr>
                }
              </tbody>
            </table>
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

    .tab-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; background: #fff; padding: 0.5rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .tab-btn { padding: 0.6rem 1.1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.9rem; color: #475569; cursor: pointer; }
    .tab-btn:hover { background: #f1f5f9; color: #0f172a; }
    .tab-active { background: #eff6ff !important; color: #1d4ed8 !important; }

    .master-grid { display: grid; grid-template-columns: 360px 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .master-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    .form-stack { display: flex; flex-direction: column; gap: 0.85rem; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
    .form-group label { font-size: 0.82rem; font-weight: 600; color: #334155; }
    .shop-input { width: 100%; padding: 0.58rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }
    .btn-shop-primary { background: #2563eb; color: #fff; padding: 0.7rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; border: none; cursor: pointer; margin-top: 0.25rem; }
    .btn-shop-primary:hover { background: #1d4ed8; }
    .btn-shop-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-row { display: flex; gap: 0.5rem; align-items: center; }
    .btn-shop-cancel { background: #fff; color: #475569; padding: 0.68rem 1rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; border: 1px solid #cbd5e1; cursor: pointer; margin-top: 0.25rem; }
    .btn-edit-mini { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 0.28rem 0.65rem; border-radius: 6px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
    .btn-edit-mini:hover { background: #dbeafe; }

    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.65rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .sub-code { font-size: 0.75rem; color: #94a3b8; }
    .text-muted { color: #64748b; }
    .text-rose { color: #dc2626; font-weight: 600; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }
  `]
})
export class ShopMastersComponent implements OnInit {
  private api = inject(ApiService);
  private salesService = inject(SalesService);
  private purchasesService = inject(PurchasesService);
  private notify = inject(NotificationService);

  tab = signal<'products' | 'categories' | 'customers' | 'suppliers'>('products');
  saving = signal(false);

  products = signal<any[]>([]);
  categories = signal<any[]>([]);
  uoms = signal<any[]>([]);
  customers = signal<any[]>([]);
  suppliers = signal<any[]>([]);
  editingCustomerId = signal<string | null>(null);
  editingCustomerRef = signal<any | null>(null);

  productForm = {
    name: '',
    sku: '',
    categoryId: '',
    purchasePrice: 0,
    sellingPrice: 0,
    initialQuantity: 0,
    minStockLevel: 5
  };

  categoryForm = { name: '', description: '' };
  customerForm = { name: '', phone: '', billingAddress: '' };
  supplierForm = { name: '', phone: '', city: '' };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.products.set(items);
      }
    });

    this.api.get<any>('categories').subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) {
          this.categories.set(items);
          if (items.length > 0 && !this.productForm.categoryId) {
            this.productForm.categoryId = items[0].id;
          }
        }
      }
    });

    this.api.get<any>('unitsofmeasure').subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.uoms.set(items);
      }
    });

    this.salesService.getCustomers(undefined, true, 1, 200).subscribe({
      next: (res) => {
        if (res.data?.items) this.customers.set(res.data.items);
      }
    });

    this.purchasesService.getSuppliers(undefined, true, 1, 200).subscribe({
      next: (res) => {
        if (res.data?.items) this.suppliers.set(res.data.items);
      }
    });
  }

  saveProduct(): void {
    if (!this.productForm.name.trim()) {
      this.notify.warning('Name Required', 'Please enter a product name.');
      return;
    }

    this.saving.set(true);
    const sku = this.productForm.sku.trim() || `ITEM-${Date.now().toString().slice(-5)}`;
    const payload: any = {
      name: this.productForm.name.trim(),
      sku,
      purchasePrice: Number(this.productForm.purchasePrice || 0),
      sellingPrice: Number(this.productForm.sellingPrice || 0),
      taxRate: 0,
      minStockLevel: Number(this.productForm.minStockLevel || 5),
      initialQuantity: Number(this.productForm.initialQuantity || 0),
      categoryId: this.productForm.categoryId || this.categories()[0]?.id,
      unitOfMeasureId: this.uoms()[0]?.id
    };

    this.api.post('products', payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('Product Saved', `${payload.name} added.`);
        this.productForm = {
          name: '',
          sku: '',
          categoryId: this.categories()[0]?.id || '',
          purchasePrice: 0,
          sellingPrice: 0,
          initialQuantity: 0,
          minStockLevel: 5
        };
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Save Failed', err?.error?.message || 'Could not save product.');
      }
    });
  }

  saveCategory(): void {
    if (!this.categoryForm.name.trim()) {
      this.notify.warning('Name Required', 'Please enter a category name.');
      return;
    }
    this.saving.set(true);
    this.api.post('categories', {
      name: this.categoryForm.name.trim(),
      description: this.categoryForm.description.trim()
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('Category Saved', `${this.categoryForm.name} added.`);
        this.categoryForm = { name: '', description: '' };
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Save Failed', err?.error?.message || 'Could not save category.');
      }
    });
  }

  editCustomer(c: any): void {
    this.editingCustomerId.set(c.id);
    this.editingCustomerRef.set(c);
    this.customerForm = {
      name: c.name || '',
      phone: c.phone || '',
      billingAddress: c.billingAddress || ''
    };
  }

  cancelEditCustomer(): void {
    this.editingCustomerId.set(null);
    this.editingCustomerRef.set(null);
    this.customerForm = { name: '', phone: '', billingAddress: '' };
  }

  saveCustomer(): void {
    if (!this.customerForm.name.trim()) {
      this.notify.warning('Name Required', 'Please enter a customer name.');
      return;
    }
    this.saving.set(true);
    const editId = this.editingCustomerId();

    if (editId) {
      const existing = this.editingCustomerRef() || {};
      this.salesService.updateCustomer(editId, {
        ...existing,
        name: this.customerForm.name.trim(),
        phone: this.customerForm.phone.trim() || undefined,
        billingAddress: this.customerForm.billingAddress.trim() || undefined
      }).subscribe({
        next: () => {
          this.saving.set(false);
          this.notify.success('Customer Updated', `${this.customerForm.name} updated.`);
          this.cancelEditCustomer();
          this.loadAll();
        },
        error: (err) => {
          this.saving.set(false);
          this.notify.error('Update Failed', err?.error?.message || 'Could not update customer.');
        }
      });
      return;
    }

    this.salesService.createCustomer({
      name: this.customerForm.name.trim(),
      phone: this.customerForm.phone.trim() || undefined,
      billingAddress: this.customerForm.billingAddress.trim() || undefined,
      creditLimit: 50000
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('Customer Saved', `${this.customerForm.name} added.`);
        this.customerForm = { name: '', phone: '', billingAddress: '' };
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Save Failed', err?.error?.message || 'Could not save customer.');
      }
    });
  }

  saveSupplier(): void {
    if (!this.supplierForm.name.trim()) {
      this.notify.warning('Name Required', 'Please enter a supplier name.');
      return;
    }
    this.saving.set(true);
    this.purchasesService.createSupplier({
      name: this.supplierForm.name.trim(),
      phone: this.supplierForm.phone.trim() || undefined,
      city: this.supplierForm.city.trim() || undefined,
      paymentTermsDays: 30
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('Supplier Saved', `${this.supplierForm.name} added.`);
        this.supplierForm = { name: '', phone: '', city: '' };
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Save Failed', err?.error?.message || 'Could not save supplier.');
      }
    });
  }
}
