import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothSupplier,
  CreateClothSupplierRequest,
  ClothPurchaseSummary
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-suppliers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-suppliers-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; PROCUREMENT PARTNERS</span>
          </div>
          <h1 class="page-title mt-1">Apparel Suppliers & Textile Mills</h1>
          <p class="page-subtitle">Manage garment manufacturers, fabric mills, credit terms, and supplier payable balances.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/purchase/entry" class="btn btn-secondary">
            <span>📥 Inward Purchase Entry</span>
          </a>
          <button (click)="openCreateModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Supplier Mill</span>
          </button>
        </div>
      </div>

      <!-- KPI Summary Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <span class="kpi-label">Active Suppliers & Mills</span>
          <span class="kpi-val text-white">{{ suppliers().length }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Outstanding Payables</span>
          <span class="kpi-val text-rose">₹{{ totalPayables().toLocaleString('en-IN') }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Lifetime Purchases</span>
          <span class="kpi-val text-indigo">₹{{ (summary()?.totalPurchasesValue || 0).toLocaleString('en-IN') }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Bills Cleared</span>
          <span class="kpi-val text-emerald">₹{{ (summary()?.totalPaidAmount || 0).toLocaleString('en-IN') }}</span>
        </div>
      </div>

      <!-- Top Search Bar -->
      <div class="search-bar-wrap mt-4">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="Search suppliers by mill name, city, GSTIN, or contact person..."
            class="form-control-search" />
        </div>
      </div>

      <!-- Suppliers Grid -->
      <div class="suppliers-grid mt-3">
        <div *ngFor="let s of filteredSuppliers()" class="glass-card supplier-card">
          <div class="supplier-card-header">
            <div class="supplier-avatar-box">
              <span>{{ s.supplierName.slice(0, 2).toUpperCase() }}</span>
            </div>
            <div class="supplier-header-info">
              <h3 class="supplier-name">{{ s.supplierName }}</h3>
              <span class="supplier-city" *ngIf="s.city || s.state">{{ s.city }}{{ s.city && s.state ? ', ' : '' }}{{ s.state }}</span>
            </div>
            <span class="status-pill active" *ngIf="s.isActive">Active</span>
          </div>

          <div class="supplier-contact-strip">
            <div class="contact-item" *ngIf="s.contactPerson">
              <span class="c-label">Contact:</span>
              <span class="c-val">{{ s.contactPerson }}</span>
            </div>
            <div class="contact-item" *ngIf="s.phone">
              <span class="c-label">Phone:</span>
              <span class="c-val">{{ s.phone }}</span>
            </div>
            <div class="contact-item" *ngIf="s.gstin">
              <span class="c-label">GSTIN:</span>
              <span class="c-val font-mono">{{ s.gstin }}</span>
            </div>
          </div>

          <div class="supplier-financials-grid">
            <div class="fin-item">
              <span class="f-label">Payment Terms</span>
              <span class="f-val text-fuchsia">{{ s.paymentTerms }}</span>
            </div>
            <div class="fin-item">
              <span class="f-label">Credit Limit</span>
              <span class="f-val">₹{{ s.creditLimit.toLocaleString('en-IN') }}</span>
            </div>
            <div class="fin-item col-span-2">
              <span class="f-label">Outstanding Payable Balance</span>
              <span class="f-val font-bold" [ngClass]="s.currentPayableBalance > 0 ? 'text-rose' : 'text-emerald'">
                ₹{{ s.currentPayableBalance.toLocaleString('en-IN') }}
              </span>
            </div>
          </div>

          <div class="supplier-footer">
            <span class="bills-tag">{{ s.billsCount }} Purchase Bills</span>
            <a routerLink="/cloth-hub/purchase/entry" class="btn btn-xs btn-outline-fuchsia">
              + Inward Bill
            </a>
          </div>
        </div>

        <div *ngIf="filteredSuppliers().length === 0" class="empty-state-box col-span-all glass-card">
          <p class="text-muted">No suppliers found matching your query.</p>
        </div>
      </div>

      <!-- MODAL: ADD SUPPLIER -->
      <div *ngIf="showCreateModal()" class="modal-backdrop" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Register Apparel Supplier / Mill</h3>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-3">
              <label class="form-label">Supplier / Mill Name *</label>
              <input
                type="text"
                [(ngModel)]="newSupplierName"
                class="form-control"
                placeholder="e.g. Raymond Fabrics Ltd, Surat Saree Hub" />
            </div>

            <div class="form-grid-2 mb-3">
              <div class="form-group">
                <label class="form-label">Contact Person</label>
                <input
                  type="text"
                  [(ngModel)]="newContactPerson"
                  class="form-control"
                  placeholder="e.g. Rajesh Sharma" />
              </div>
              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input
                  type="text"
                  [(ngModel)]="newPhone"
                  class="form-control"
                  placeholder="+91 98200 11223" />
              </div>
            </div>

            <div class="form-grid-2 mb-3">
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input
                  type="email"
                  [(ngModel)]="newEmail"
                  class="form-control"
                  placeholder="orders@mill.com" />
              </div>
              <div class="form-group">
                <label class="form-label">GSTIN (15 Digits)</label>
                <input
                  type="text"
                  [(ngModel)]="newGstin"
                  class="form-control font-mono"
                  placeholder="27AAACR1234F1Z5"
                  style="text-transform: uppercase;" />
              </div>
            </div>

            <div class="form-grid-2 mb-3">
              <div class="form-group">
                <label class="form-label">City</label>
                <input
                  type="text"
                  [(ngModel)]="newCity"
                  class="form-control"
                  placeholder="Mumbai, Surat, Ludhiana..." />
              </div>
              <div class="form-group">
                <label class="form-label">State</label>
                <input
                  type="text"
                  [(ngModel)]="newState"
                  class="form-control"
                  placeholder="Maharashtra, Gujarat, Punjab..." />
              </div>
            </div>

            <div class="form-grid-2 mb-3">
              <div class="form-group">
                <label class="form-label">Payment Terms *</label>
                <select [(ngModel)]="newPaymentTerms" class="form-control">
                  <option value="Net 15 Days">Net 15 Days</option>
                  <option value="Net 30 Days">Net 30 Days</option>
                  <option value="Net 45 Days">Net 45 Days</option>
                  <option value="Advance">Advance Payment</option>
                  <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Credit Limit (₹)</label>
                <input
                  type="number"
                  [(ngModel)]="newCreditLimit"
                  class="form-control"
                  placeholder="500000" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Factory / Mill Address</label>
              <textarea
                [(ngModel)]="newAddress"
                class="form-control"
                rows="2"
                placeholder="Plot / Street / Industrial Area..."></textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModal()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="!newSupplierName"
              (click)="saveSupplier()">
              Save Supplier
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-suppliers-page {
      padding: 1.5rem;
      max-width: 1600px;
      margin: 0 auto;
    }

    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(236, 72, 153, 0.12);
      border: 1px solid rgba(236, 72, 153, 0.3);
      color: #f472b6;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
    }

    .pill-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ec4899;
      box-shadow: 0 0 8px #ec4899;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.5rem;
      gap: 1rem;
    }

    .page-title {
      font-size: 1.75rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .page-subtitle {
      font-size: 0.875rem;
      color: #94a3b8;
      margin-top: 0.25rem;
    }

    .header-actions {
      display: flex;
      gap: 0.75rem;
    }

    /* KPI Strip */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
    }

    .glass-card {
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      backdrop-filter: blur(12px);
    }

    .kpi-card {
      padding: 1.15rem 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .kpi-label {
      font-size: 0.725rem;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .kpi-val {
      font-size: 1.4rem;
      font-weight: 800;
    }

    /* Search */
    .search-bar-wrap {
      max-width: 480px;
    }

    .search-box {
      position: relative;
    }

    .search-icon {
      position: absolute;
      left: 0.85rem;
      top: 50%;
      transform: translateY(-50%);
      font-size: 0.85rem;
    }

    .form-control-search {
      width: 100%;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 0.55rem 0.75rem 0.55rem 2.25rem;
      color: #ffffff;
      font-size: 0.85rem;
      outline: none;
    }

    .form-control-search:focus {
      border-color: #ec4899;
    }

    /* Grid */
    .suppliers-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      gap: 1.25rem;
    }

    .supplier-card {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      transition: transform 0.2s, border-color 0.2s;
    }

    .supplier-card:hover {
      transform: translateY(-2px);
      border-color: rgba(236, 72, 153, 0.35);
    }

    .supplier-card-header {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }

    .supplier-avatar-box {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.2), rgba(168, 85, 247, 0.2));
      border: 1px solid rgba(236, 72, 153, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      font-weight: 800;
      color: #f472b6;
      flex-shrink: 0;
    }

    .supplier-header-info {
      flex: 1;
    }

    .supplier-name {
      font-size: 1.05rem;
      font-weight: 700;
      color: #ffffff;
    }

    .supplier-city {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .status-pill {
      font-size: 0.68rem;
      font-weight: 600;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
    }

    .status-pill.active {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .supplier-contact-strip {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      background: rgba(0, 0, 0, 0.2);
      padding: 0.6rem 0.75rem;
      border-radius: 8px;
      font-size: 0.78rem;
    }

    .contact-item {
      display: flex;
      justify-content: space-between;
    }

    .c-label { color: #64748b; }
    .c-val { color: #cbd5e1; }

    .supplier-financials-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.65rem;
      background: rgba(0, 0, 0, 0.2);
      padding: 0.65rem 0.75rem;
      border-radius: 8px;
    }

    .col-span-2 { grid-column: span 2; }

    .fin-item {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .f-label {
      font-size: 0.68rem;
      color: #64748b;
      text-transform: uppercase;
    }

    .f-val {
      font-size: 0.85rem;
      color: #cbd5e1;
    }

    .supplier-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: auto;
      padding-top: 0.4rem;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .bills-tag {
      font-size: 0.72rem;
      color: #94a3b8;
    }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal-card {
      width: 100%;
      max-width: 520px;
      background: #0f172a;
      border: 1px solid rgba(236, 72, 153, 0.3);
      border-radius: 14px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.15rem 1.25rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .modal-header h3 { font-size: 1.1rem; font-weight: 700; color: #ffffff; }

    .close-btn { background: transparent; border: none; color: #94a3b8; font-size: 1.1rem; cursor: pointer; }

    .modal-body { padding: 1.25rem; max-height: 75vh; overflow-y: auto; }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1rem 1.25rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(0, 0, 0, 0.2);
    }

    .form-grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.85rem; }

    .form-group { display: flex; flex-direction: column; gap: 0.35rem; }

    .form-label { font-size: 0.75rem; font-weight: 600; color: #cbd5e1; }

    .form-control {
      width: 100%;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      color: #ffffff;
      font-size: 0.85rem;
      outline: none;
    }

    .form-control:focus { border-color: #ec4899; }

    .empty-state-box {
      padding: 3rem 1rem;
      text-align: center;
    }

    .col-span-all { grid-column: 1 / -1; }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.85rem;
      font-weight: 600;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .btn-xs { padding: 0.25rem 0.55rem; font-size: 0.72rem; }

    .btn-primary {
      background: linear-gradient(135deg, #ec4899 0%, #a855f7 100%);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(236, 72, 153, 0.35);
    }

    .btn-primary:hover:not(:disabled) {
      box-shadow: 0 6px 16px rgba(236, 72, 153, 0.5);
      transform: translateY(-1px);
    }

    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #ffffff;
    }

    .btn-secondary:hover { background: rgba(255, 255, 255, 0.12); }

    .btn-outline-fuchsia {
      background: rgba(236, 72, 153, 0.1);
      border: 1px solid rgba(236, 72, 153, 0.35);
      color: #f472b6;
    }

    .btn-outline-fuchsia:hover { background: rgba(236, 72, 153, 0.2); color: #ffffff; }

    .mt-1 { margin-top: 0.25rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1rem; }
    .mb-3 { margin-bottom: 0.75rem; }
    .text-white { color: #ffffff; }
    .text-fuchsia { color: #f472b6; }
    .text-rose { color: #f43f5e; }
    .text-emerald { color: #34d399; }
    .text-indigo { color: #a5b4fc; }
    .text-muted { color: #94a3b8; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
  `]
})
export class ClothSuppliersComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  suppliers = signal<ClothSupplier[]>([]);
  summary = signal<ClothPurchaseSummary | null>(null);
  searchQuery = '';
  showCreateModal = signal(false);

  // Form
  newSupplierName = '';
  newContactPerson = '';
  newPhone = '';
  newEmail = '';
  newGstin = '';
  newAddress = '';
  newCity = '';
  newState = '';
  newPaymentTerms = 'Net 30 Days';
  newCreditLimit = 500000;

  ngOnInit(): void {
    this.loadSuppliers();
    this.loadSummary();
  }

  loadSuppliers(): void {
    this.clothService.getSuppliers().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.suppliers.set(res.data);
        }
      }
    });
  }

  loadSummary(): void {
    this.clothService.getPurchaseSummary().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.summary.set(res.data);
        }
      }
    });
  }

  totalPayables(): number {
    return this.suppliers().reduce((sum, s) => sum + s.currentPayableBalance, 0);
  }

  filteredSuppliers(): ClothSupplier[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.suppliers();

    return this.suppliers().filter(s =>
      s.supplierName.toLowerCase().includes(q) ||
      (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
      (s.city && s.city.toLowerCase().includes(q)) ||
      (s.gstin && s.gstin.toLowerCase().includes(q))
    );
  }

  openCreateModal(): void {
    this.newSupplierName = '';
    this.newContactPerson = '';
    this.newPhone = '';
    this.newEmail = '';
    this.newGstin = '';
    this.newAddress = '';
    this.newCity = '';
    this.newState = '';
    this.newPaymentTerms = 'Net 30 Days';
    this.newCreditLimit = 500000;
    this.showCreateModal.set(true);
  }

  closeModal(): void {
    this.showCreateModal.set(false);
  }

  saveSupplier(): void {
    if (!this.newSupplierName) return;

    const req: CreateClothSupplierRequest = {
      supplierName: this.newSupplierName.trim(),
      contactPerson: this.newContactPerson?.trim(),
      phone: this.newPhone?.trim(),
      email: this.newEmail?.trim(),
      gstin: this.newGstin?.trim().toUpperCase(),
      address: this.newAddress?.trim(),
      city: this.newCity?.trim(),
      state: this.newState?.trim(),
      paymentTerms: this.newPaymentTerms,
      creditLimit: Number(this.newCreditLimit) || 500000
    };

    this.clothService.createSupplier(req).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success('Supplier Saved', `${res.data?.supplierName} registered.`);
          this.closeModal();
          this.loadSuppliers();
        } else {
          this.notify.error(res.message || 'Failed to save supplier');
        }
      },
      error: (err) => this.notify.error('Network Error', err.error?.message || err.message)
    });
  }
}
