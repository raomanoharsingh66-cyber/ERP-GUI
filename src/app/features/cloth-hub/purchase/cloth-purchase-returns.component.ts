import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothPurchaseReturn,
  ClothSupplier,
  ClothProductDetail,
  CreateClothPurchaseReturnRequest
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

interface DraftReturnItem {
  clothProductVariantId: string;
  itemDescription: string;
  quantity: number;
  unitRate: number;
  totalAmount: number;
}

@Component({
  selector: 'app-cloth-purchase-returns',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-returns-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; VENDOR RETURNS</span>
          </div>
          <h1 class="page-title mt-1">Purchase Returns & Debit Notes</h1>
          <p class="page-subtitle">Return defective, damaged, or unsellable garments to manufacturers, issue debit notes, and reconcile supplier payables.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/purchase/entry" class="btn btn-secondary">
            <span>📥 Purchase Bills</span>
          </a>
          <button (click)="openCreateModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Create Debit Note Return</span>
          </button>
        </div>
      </div>

      <!-- Summary KPI Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Debit Notes</span>
          <span class="kpi-val text-white">{{ returns().length }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Returned Garment Pieces</span>
          <span class="kpi-val text-rose">{{ totalReturnedPieces() }} <small class="unit">Pcs</small></span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Debit Value Adjusted</span>
          <span class="kpi-val text-fuchsia">₹{{ totalReturnedValue().toLocaleString('en-IN') }}</span>
        </div>
      </div>

      <!-- Returns List -->
      <div class="returns-list mt-4">
        <div *ngFor="let ret of returns()" class="glass-card ret-card">
          <div class="ret-header">
            <div class="ret-header-left">
              <span class="debit-pill font-mono">{{ ret.debitNoteNumber }}</span>
              <span class="supplier-name text-white">{{ ret.supplierName }}</span>
              <span class="reason-pill">{{ ret.reason }}</span>
              <span class="ret-date text-xs text-muted">{{ ret.returnDate | date:'mediumDate' }}</span>
            </div>

            <div class="ret-header-right">
              <span class="qty-tag">{{ ret.totalQuantity }} Pcs</span>
              <span class="val-tag font-mono text-fuchsia font-bold">
                ₹{{ ret.totalReturnAmount.toLocaleString('en-IN') }}
              </span>
            </div>
          </div>

          <p *ngIf="ret.remarks" class="ret-remarks text-xs text-muted mt-2">
            <em>Notes:</em> {{ ret.remarks }}
          </p>

          <!-- Inner Items Table -->
          <div class="table-responsive mt-3">
            <table class="inner-table">
              <thead>
                <tr>
                  <th>Garment / Variant Description</th>
                  <th class="text-center">Returned Qty</th>
                  <th class="text-right">Unit Rate (₹)</th>
                  <th class="text-right">Total Debit (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of ret.items">
                  <td class="text-white">{{ item.itemDescription }}</td>
                  <td class="text-center font-bold text-rose">{{ item.quantity }} Pcs</td>
                  <td class="text-right">₹{{ item.unitRate }}</td>
                  <td class="text-right font-mono font-bold text-white">₹{{ item.totalAmount.toLocaleString('en-IN') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div *ngIf="returns().length === 0" class="empty-state glass-card">
          <span class="empty-icon">↩️</span>
          <h3>No Purchase Returns Issued</h3>
          <p class="text-muted">Return damaged garments or manufacturing defects to textile mills with automated debit notes.</p>
        </div>
      </div>

      <!-- MODAL: CREATE PURCHASE RETURN -->
      <div *ngIf="showCreateModal()" class="modal-backdrop" (click)="closeModal()">
        <div class="modal-card wide-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Issue Vendor Purchase Return (Debit Note)</h3>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Supplier / Mill *</label>
                <select [(ngModel)]="newSupplierId" class="form-control">
                  <option value="" disabled>-- Select Supplier --</option>
                  <option *ngFor="let s of suppliers()" [value]="s.id">
                    {{ s.supplierName }} (Payable: ₹{{ s.currentPayableBalance.toLocaleString('en-IN') }})
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Return / Defect Reason *</label>
                <select [(ngModel)]="newReason" class="form-control">
                  <option value="Damaged / Defective Garment">Damaged / Defective Stitching</option>
                  <option value="Fabric Weave Tear">Fabric Weave Tear / Hole</option>
                  <option value="Colour Bleeding / Stains">Colour Bleeding / Stained Fabric</option>
                  <option value="Incorrect Size Mix">Incorrect Size Mix in Carton</option>
                  <option value="Excess / Unordered Stock">Excess / Unordered Shipment</option>
                </select>
              </div>
            </div>

            <!-- Item Selector -->
            <div class="add-item-strip mt-3">
              <div class="form-group flex-1">
                <label class="form-label">Select Garment Variant to Return</label>
                <select [(ngModel)]="selectedVariantId" class="form-control">
                  <option value="" disabled>-- Select Garment Variant --</option>
                  <ng-container *ngFor="let p of products()">
                    <option *ngFor="let v of p.variants" [value]="v.id">
                      {{ p.name }} &bull; {{ v.sku }} ({{ v.sizeName }} / {{ v.colourName }}) &bull; Available: {{ v.currentStock }} pcs
                    </option>
                  </ng-container>
                </select>
              </div>

              <div class="form-group" style="width: 90px;">
                <label class="form-label">Qty to Return</label>
                <input type="number" min="1" [(ngModel)]="itemQty" class="form-control text-center" />
              </div>

              <div class="form-group" style="width: 110px;">
                <label class="form-label">Rate (₹)</label>
                <input type="number" min="0" [(ngModel)]="itemRate" class="form-control" />
              </div>

              <button class="btn btn-secondary btn-add" (click)="addItem()">
                + Add
              </button>
            </div>

            <!-- Draft Table -->
            <div class="table-responsive mt-3" *ngIf="draftItems().length > 0">
              <table class="inner-table">
                <thead>
                  <tr>
                    <th>Variant Description</th>
                    <th class="text-center">Return Qty</th>
                    <th class="text-right">Unit Rate</th>
                    <th class="text-right">Total Debit</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of draftItems(); let i = index">
                    <td class="text-white">{{ item.itemDescription }}</td>
                    <td class="text-center font-bold">{{ item.quantity }}</td>
                    <td class="text-right">₹{{ item.unitRate }}</td>
                    <td class="text-right font-mono font-bold text-white">₹{{ item.totalAmount.toLocaleString('en-IN') }}</td>
                    <td>
                      <button class="btn-delete" (click)="removeItem(i)">✕</button>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div class="draft-total-strip mt-2">
                <span>Total Return Pieces: <strong>{{ totalDraftQty() }} Pcs</strong></span>
                <span>Debit Note Value: <strong class="text-fuchsia font-mono">₹{{ totalDraftValue().toLocaleString('en-IN') }}</strong></span>
              </div>
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Debit Note Remarks</label>
              <input
                type="text"
                [(ngModel)]="newRemarks"
                class="form-control"
                placeholder="e.g. Return approved by mill sales executive" />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModal()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="!newSupplierId || draftItems().length === 0"
              (click)="saveReturn()">
              Issue Debit Note & Deduct Stock
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-returns-page {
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

    .unit {
      font-size: 0.85rem;
      color: #94a3b8;
    }

    /* Returns Cards List */
    .returns-list {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .ret-card {
      padding: 1.25rem;
    }

    .ret-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .ret-header-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .debit-pill {
      font-size: 0.85rem;
      font-weight: 800;
      color: #f472b6;
      background: rgba(236, 72, 153, 0.15);
      border: 1px solid rgba(236, 72, 153, 0.3);
      padding: 0.2rem 0.55rem;
      border-radius: 6px;
    }

    .supplier-name {
      font-size: 1rem;
      font-weight: 700;
    }

    .reason-pill {
      background: rgba(244, 63, 94, 0.12);
      border: 1px solid rgba(244, 63, 94, 0.3);
      color: #f43f5e;
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.15rem 0.5rem;
      border-radius: 999px;
    }

    .ret-header-right {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .qty-tag {
      background: rgba(255, 255, 255, 0.05);
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-size: 0.8rem;
      color: #cbd5e1;
    }

    .inner-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.8rem;
      background: rgba(0, 0, 0, 0.25);
      border-radius: 8px;
    }

    .inner-table th {
      padding: 0.55rem 0.75rem;
      background: rgba(0, 0, 0, 0.4);
      color: #94a3b8;
      font-size: 0.72rem;
      text-transform: uppercase;
    }

    .inner-table td {
      padding: 0.6rem 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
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
      background: #0f172a;
      border: 1px solid rgba(236, 72, 153, 0.3);
      border-radius: 14px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
      overflow: hidden;
    }

    .wide-modal { max-width: 800px; }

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

    .add-item-strip {
      display: flex;
      align-items: flex-end;
      gap: 0.65rem;
      background: rgba(0, 0, 0, 0.25);
      padding: 0.85rem;
      border-radius: 8px;
    }

    .flex-1 { flex: 1; }

    .btn-add { height: 38px; }

    .btn-delete {
      background: transparent;
      border: none;
      color: #f43f5e;
      cursor: pointer;
      font-weight: 700;
    }

    .draft-total-strip {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: #cbd5e1;
      padding: 0.5rem 0.25rem;
    }

    .empty-state { padding: 3rem 1rem; text-align: center; }

    .empty-icon { font-size: 2.5rem; display: block; margin-bottom: 0.5rem; }

    /* Common Buttons */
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

    .mt-2 { margin-top: 0.5rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1rem; }
    .text-white { color: #ffffff; }
    .text-fuchsia { color: #f472b6; }
    .text-rose { color: #f43f5e; }
    .text-muted { color: #94a3b8; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
  `]
})
export class ClothPurchaseReturnsComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  returns = signal<ClothPurchaseReturn[]>([]);
  suppliers = signal<ClothSupplier[]>([]);
  products = signal<ClothProductDetail[]>([]);

  showCreateModal = signal(false);

  newSupplierId = '';
  newReason = 'Damaged / Defective Garment';
  newRemarks = '';
  draftItems = signal<DraftReturnItem[]>([]);

  selectedVariantId = '';
  itemQty = 2;
  itemRate = 650;

  ngOnInit(): void {
    this.loadReturns();
    this.loadSuppliers();
    this.loadProducts();
  }

  loadReturns(): void {
    this.clothService.getPurchaseReturns().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.returns.set(res.data);
        }
      }
    });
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

  loadProducts(): void {
    this.clothService.getProducts().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.products.set(res.data);
        }
      }
    });
  }

  totalReturnedPieces(): number {
    return this.returns().reduce((sum, r) => sum + r.totalQuantity, 0);
  }

  totalReturnedValue(): number {
    return this.returns().reduce((sum, r) => sum + r.totalReturnAmount, 0);
  }

  openCreateModal(): void {
    this.newSupplierId = this.suppliers()[0]?.id || '';
    this.newReason = 'Damaged / Defective Garment';
    this.newRemarks = '';
    this.draftItems.set([]);
    this.selectedVariantId = '';
    this.itemQty = 2;
    this.itemRate = 650;
    this.showCreateModal.set(true);
  }

  closeModal(): void {
    this.showCreateModal.set(false);
  }

  addItem(): void {
    if (!this.selectedVariantId) {
      this.notify.warning('Please select a garment variant.');
      return;
    }

    for (const p of this.products()) {
      const v = p.variants.find(varItem => varItem.id === this.selectedVariantId);
      if (v) {
        const lineTotal = this.itemQty * this.itemRate;
        this.draftItems.update(items => [
          ...items,
          {
            clothProductVariantId: v.id,
            itemDescription: `${p.name} - ${v.sizeName}/${v.colourName} (${v.sku})`,
            quantity: Number(this.itemQty),
            unitRate: Number(this.itemRate),
            totalAmount: lineTotal
          }
        ]);
        break;
      }
    }
  }

  removeItem(index: number): void {
    this.draftItems.update(items => items.filter((_, i) => i !== index));
  }

  totalDraftQty(): number {
    return this.draftItems().reduce((sum, i) => sum + i.quantity, 0);
  }

  totalDraftValue(): number {
    return this.draftItems().reduce((sum, i) => sum + i.totalAmount, 0);
  }

  saveReturn(): void {
    if (!this.newSupplierId || this.draftItems().length === 0) return;

    const req: CreateClothPurchaseReturnRequest = {
      clothSupplierId: this.newSupplierId,
      reason: this.newReason,
      remarks: this.newRemarks,
      items: this.draftItems().map(i => ({
        clothProductVariantId: i.clothProductVariantId,
        itemDescription: i.itemDescription,
        quantity: i.quantity,
        unitRate: i.unitRate
      }))
    };

    this.clothService.createPurchaseReturn(req).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(
            'Debit Note Issued',
            `Debit Note [${res.data?.debitNoteNumber}] issued to supplier. Stock deducted.`
          );
          this.closeModal();
          this.loadReturns();
        } else {
          this.notify.error(res.message || 'Failed to process return');
        }
      },
      error: (err) => this.notify.error('Network Error', err.error?.message || err.message)
    });
  }
}
