import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothStockAdjustment,
  ClothStockLedger,
  ClothProductDetail,
  ClothProductVariant,
  CreateClothStockAdjustmentRequest
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

type AuditTab = 'adjustments' | 'ledger';

interface AdjustmentDraftItem {
  variantId: string;
  variantSku: string;
  productName: string;
  sizeName: string;
  colourName: string;
  previousStock: number;
  newStock: number;
  diff: number;
  unitCost: number;
}

@Component({
  selector: 'app-cloth-stock-adjustment',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-adjustment-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; STOCK AUDIT & RECONCILIATION</span>
          </div>
          <h1 class="page-title mt-1">Physical Stock Audit & Movement Ledger</h1>
          <p class="page-subtitle">Reconcile physical showroom counts against system records, adjust shrinkage/damages, and trace all garment movements.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/inventory/stock" class="btn btn-secondary">
            <span>👕 Stock Matrix</span>
          </a>
          <button (click)="openNewAdjustmentModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>New Physical Stock Audit</span>
          </button>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tabs-nav-bar">
        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'adjustments'"
          (click)="activeTab.set('adjustments')">
          <span class="tab-icon">⚖️</span>
          <span>Stock Adjustments History</span>
          <span class="tab-badge">{{ adjustments().length }}</span>
        </button>

        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'ledger'"
          (click)="activeTab.set('ledger')">
          <span class="tab-icon">📜</span>
          <span>Live Stock Movement Ledger (Audit Trail)</span>
          <span class="tab-badge">{{ ledgerEntries().length }}</span>
        </button>
      </div>

      <!-- TAB 1: ADJUSTMENTS HISTORY -->
      <div *ngIf="activeTab() === 'adjustments'" class="tab-content animate-fade-in">
        <div class="adjustments-list">
          <div *ngFor="let adj of adjustments()" class="glass-card adj-card">
            <div class="adj-header">
              <div class="adj-meta-left">
                <span class="adj-number">{{ adj.adjustmentNumber }}</span>
                <span class="adj-reason-pill" [ngClass]="getReasonClass(adj.reason)">
                  {{ adj.reason }}
                </span>
                <span class="adj-date">{{ adj.adjustmentDate | date:'medium' }}</span>
              </div>
              <div class="adj-meta-right">
                <span class="adj-impact" [ngClass]="adj.totalNetQuantityDiff >= 0 ? 'text-emerald' : 'text-rose'">
                  {{ adj.totalNetQuantityDiff >= 0 ? '+' : '' }}{{ adj.totalNetQuantityDiff }} Pcs
                </span>
                <span class="adj-val-impact font-mono">
                  Impact: ₹{{ adj.totalValueImpact.toLocaleString('en-IN') }}
                </span>
              </div>
            </div>

            <p *ngIf="adj.remarks" class="adj-remarks">
              <em>Note:</em> {{ adj.remarks }}
            </p>

            <!-- Inner Items Table -->
            <div class="table-responsive mt-3">
              <table class="inner-table">
                <thead>
                  <tr>
                    <th>Variant SKU</th>
                    <th>Garment Product</th>
                    <th>Size &bull; Colour</th>
                    <th class="text-center">Previous Stock</th>
                    <th class="text-center">Physical Count</th>
                    <th class="text-center">Difference</th>
                    <th class="text-right">Unit Cost</th>
                    <th class="text-right">Valuation Impact</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of adj.items">
                    <td class="font-mono text-fuchsia">{{ item.variantSku }}</td>
                    <td class="text-white">{{ item.productName }}</td>
                    <td>
                      <span class="size-badge">{{ item.sizeName }}</span>
                      <span class="colour-badge">{{ item.colourName }}</span>
                    </td>
                    <td class="text-center">{{ item.previousStock }}</td>
                    <td class="text-center font-bold text-white">{{ item.adjustedStock }}</td>
                    <td class="text-center font-bold" [ngClass]="item.difference >= 0 ? 'text-emerald' : 'text-rose'">
                      {{ item.difference >= 0 ? '+' : '' }}{{ item.difference }}
                    </td>
                    <td class="text-right">₹{{ item.unitCost }}</td>
                    <td class="text-right font-mono" [ngClass]="item.totalValueImpact >= 0 ? 'text-emerald' : 'text-rose'">
                      {{ item.totalValueImpact >= 0 ? '+' : '' }}₹{{ item.totalValueImpact.toLocaleString('en-IN') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div *ngIf="adjustments().length === 0" class="empty-state glass-card">
            <span class="empty-icon">⚖️</span>
            <h3>No Stock Audits Recorded</h3>
            <p class="text-muted">Perform physical audits to reconcile inventory discrepancy or record damages and shrinkage.</p>
          </div>
        </div>
      </div>

      <!-- TAB 2: STOCK LEDGER AUDIT TRAIL -->
      <div *ngIf="activeTab() === 'ledger'" class="tab-content animate-fade-in">
        <div class="glass-card ledger-table-card">
          <div class="table-responsive">
            <table class="retail-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Transaction Type</th>
                  <th>Reference #</th>
                  <th>Variant SKU</th>
                  <th>Garment & Specs</th>
                  <th class="text-center">Qty In (+)</th>
                  <th class="text-center">Qty Out (-)</th>
                  <th class="text-center">Running Balance</th>
                  <th>Movement Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let row of ledgerEntries()">
                  <td class="font-mono text-xs text-muted">
                    {{ row.transactionDate | date:'short' }}
                  </td>
                  <td>
                    <span class="tx-badge" [ngClass]="getTxClass(row.transactionType)">
                      {{ row.transactionType }}
                    </span>
                  </td>
                  <td class="font-mono text-fuchsia">{{ row.referenceNumber }}</td>
                  <td class="font-mono text-white">{{ row.variantSku }}</td>
                  <td>
                    <span class="text-white">{{ row.productName }}</span>
                    <div class="text-xs text-muted">
                      {{ row.sizeName }} &bull; {{ row.colourName }}
                    </div>
                  </td>
                  <td class="text-center font-bold text-emerald">
                    {{ row.quantityIn > 0 ? '+' + row.quantityIn : '&mdash;' }}
                  </td>
                  <td class="text-center font-bold text-rose">
                    {{ row.quantityOut > 0 ? '-' + row.quantityOut : '&mdash;' }}
                  </td>
                  <td class="text-center font-bold text-white">
                    <span class="balance-pill">{{ row.runningBalance }} Pcs</span>
                  </td>
                  <td class="text-xs text-muted">{{ row.notes || 'Normal Transaction' }}</td>
                </tr>

                <tr *ngIf="ledgerEntries().length === 0">
                  <td colspan="9" class="text-center py-6 text-muted">No stock movements recorded yet.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- MODAL: NEW PHYSICAL AUDIT / ADJUSTMENT -->
      <div *ngIf="showModal()" class="modal-backdrop" (click)="closeModal()">
        <div class="modal-card wide-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>New Physical Stock Audit & Reconcile</h3>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Audit / Adjustment Reason *</label>
                <select [(ngModel)]="newReason" class="form-control">
                  <option value="Physical Count Reconcile">Physical Count Reconcile (Cycle Count)</option>
                  <option value="Damaged Garment">Damaged / Defective Garment Discard</option>
                  <option value="Theft or Shrinkage">Theft / Loss / Shoplifting Shrinkage</option>
                  <option value="Sample / Display Piece">Display Showroom Sample / Mannequin</option>
                  <option value="Returned to Vendor">Defective Return to Manufacturer</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Audit Remarks / Audit Reference</label>
                <input
                  type="text"
                  [(ngModel)]="newRemarks"
                  class="form-control"
                  placeholder="e.g. End of Month Showroom Audit" />
              </div>
            </div>

            <!-- Item Selector -->
            <div class="add-item-strip mt-3">
              <div class="form-group flex-1">
                <label class="form-label">Select Garment Variant to Add to Audit</label>
                <select
                  [(ngModel)]="selectedVariantIdToAdd"
                  class="form-control">
                  <option value="" disabled>-- Select Garment Variant --</option>
                  <ng-container *ngFor="let p of products()">
                    <option *ngFor="let v of p.variants" [value]="v.id">
                      {{ p.name }} &bull; {{ v.sku }} ({{ v.sizeName }} / {{ v.colourName }}) &bull; Stock: {{ v.currentStock }} pcs
                    </option>
                  </ng-container>
                </select>
              </div>
              <button
                class="btn btn-secondary btn-add-item"
                [disabled]="!selectedVariantIdToAdd"
                (click)="addItemToDraft()">
                + Add Item
              </button>
            </div>

            <!-- Draft Table -->
            <div class="draft-items-table-wrap mt-3" *ngIf="draftItems().length > 0">
              <table class="inner-table">
                <thead>
                  <tr>
                    <th>Variant SKU</th>
                    <th>Garment</th>
                    <th>Size &bull; Colour</th>
                    <th class="text-center">System Stock</th>
                    <th class="text-center">Physical Verified Count *</th>
                    <th class="text-center">Difference</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of draftItems(); let i = index">
                    <td class="font-mono text-fuchsia">{{ item.variantSku }}</td>
                    <td class="text-white">{{ item.productName }}</td>
                    <td>{{ item.sizeName }} &bull; {{ item.colourName }}</td>
                    <td class="text-center">{{ item.previousStock }}</td>
                    <td class="text-center">
                      <input
                        type="number"
                        min="0"
                        [(ngModel)]="item.newStock"
                        (ngModelChange)="onStockChange(item)"
                        class="form-control-qty" />
                    </td>
                    <td class="text-center font-bold" [ngClass]="item.diff >= 0 ? 'text-emerald' : 'text-rose'">
                      {{ item.diff >= 0 ? '+' : '' }}{{ item.diff }}
                    </td>
                    <td>
                      <button class="btn-delete" (click)="removeItem(i)">✕</button>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div class="draft-summary-strip mt-2">
                <span>Total Items: <strong>{{ draftItems().length }}</strong></span>
                <span>Net Difference: <strong [ngClass]="netDifference() >= 0 ? 'text-emerald' : 'text-rose'">
                  {{ netDifference() >= 0 ? '+' : '' }}{{ netDifference() }} Pcs
                </strong></span>
              </div>
            </div>

            <div *ngIf="draftItems().length === 0" class="empty-draft-box mt-3">
              <span>Select garment variants above to verify physical stock.</span>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModal()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="draftItems().length === 0"
              (click)="saveAdjustment()">
              Post Audit & Update Balances
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-adjustment-page {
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

    /* Tabs Bar */
    .tabs-nav-bar {
      display: flex;
      gap: 0.5rem;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 0.4rem;
      margin-bottom: 1.5rem;
    }

    .tab-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #94a3b8;
      background: transparent;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .tab-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.04);
    }

    .tab-btn.active {
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.25) 0%, rgba(168, 85, 247, 0.25) 100%);
      color: #f472b6;
      border: 1px solid rgba(236, 72, 153, 0.4);
    }

    .tab-badge {
      background: rgba(255, 255, 255, 0.1);
      color: #e2e8f0;
      font-size: 0.7rem;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
    }

    .glass-card {
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      backdrop-filter: blur(12px);
    }

    .adjustments-list {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .adj-card {
      padding: 1.25rem;
    }

    .adj-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .adj-meta-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .adj-number {
      font-size: 1.05rem;
      font-weight: 800;
      color: #ffffff;
      font-family: monospace;
    }

    .adj-reason-pill {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
    }

    .reason-reconcile { background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.3); }
    .reason-damage { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }
    .reason-shrinkage { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .reason-sample { background: rgba(168, 85, 247, 0.15); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.3); }

    .adj-date {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .adj-meta-right {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .adj-impact {
      font-size: 1.1rem;
      font-weight: 800;
    }

    .adj-val-impact {
      font-size: 0.85rem;
      color: #94a3b8;
    }

    .adj-remarks {
      font-size: 0.8rem;
      color: #cbd5e1;
      margin-top: 0.5rem;
    }

    /* Inner Table */
    .inner-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.8rem;
      background: rgba(0, 0, 0, 0.25);
      border-radius: 8px;
      overflow: hidden;
    }

    .inner-table th {
      padding: 0.6rem 0.75rem;
      background: rgba(0, 0, 0, 0.4);
      color: #94a3b8;
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
    }

    .inner-table td {
      padding: 0.65rem 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }

    .size-badge {
      background: rgba(99, 102, 241, 0.15);
      color: #a5b4fc;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
      margin-right: 0.35rem;
    }

    .colour-badge {
      background: rgba(236, 72, 153, 0.15);
      color: #f472b6;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
    }

    /* Ledger Table */
    .ledger-table-card {
      padding: 1.25rem;
    }

    .retail-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.825rem;
    }

    .retail-table th {
      padding: 0.8rem 0.75rem;
      background: rgba(0, 0, 0, 0.3);
      color: #94a3b8;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .retail-table td {
      padding: 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }

    .tx-badge {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
    }

    .tx-boxunpack { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .tx-boxpack { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
    .tx-adj { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
    .tx-pos { background: rgba(236, 72, 153, 0.15); color: #f472b6; }

    .balance-pill {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      padding: 0.15rem 0.5rem;
      border-radius: 999px;
      font-size: 0.75rem;
    }

    /* Modals & Forms */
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
      gap: 0.75rem;
      background: rgba(0, 0, 0, 0.25);
      padding: 0.85rem;
      border-radius: 8px;
    }

    .flex-1 { flex: 1; }

    .btn-add-item { height: 38px; }

    .form-control-qty {
      width: 70px;
      background: rgba(0, 0, 0, 0.5);
      border: 1px solid rgba(236, 72, 153, 0.4);
      border-radius: 4px;
      padding: 0.3rem 0.5rem;
      color: #ffffff;
      font-weight: 800;
      text-align: center;
    }

    .btn-delete {
      background: transparent;
      border: none;
      color: #f43f5e;
      cursor: pointer;
      font-weight: 700;
    }

    .draft-summary-strip {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: #cbd5e1;
      padding: 0.5rem 0.25rem;
    }

    .empty-draft-box {
      text-align: center;
      padding: 1.5rem;
      color: #64748b;
      font-size: 0.85rem;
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

    .mt-1 { margin-top: 0.25rem; }
    .mt-2 { margin-top: 0.5rem; }
    .mt-3 { margin-top: 0.75rem; }
    .text-white { color: #ffffff; }
    .text-fuchsia { color: #f472b6; }
    .text-emerald { color: #34d399; }
    .text-rose { color: #f43f5e; }
    .text-muted { color: #94a3b8; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
  `]
})
export class ClothStockAdjustmentComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  activeTab = signal<AuditTab>('adjustments');
  adjustments = signal<ClothStockAdjustment[]>([]);
  ledgerEntries = signal<ClothStockLedger[]>([]);
  products = signal<ClothProductDetail[]>([]);

  showModal = signal(false);
  newReason = 'Physical Count Reconcile';
  newRemarks = '';
  selectedVariantIdToAdd = '';
  draftItems = signal<AdjustmentDraftItem[]>([]);

  ngOnInit(): void {
    this.loadAdjustments();
    this.loadLedger();
    this.loadProducts();
  }

  loadAdjustments(): void {
    this.clothService.getAdjustments().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.adjustments.set(res.data);
        }
      }
    });
  }

  loadLedger(): void {
    this.clothService.getStockLedger().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.ledgerEntries.set(res.data);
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

  openNewAdjustmentModal(): void {
    this.newReason = 'Physical Count Reconcile';
    this.newRemarks = '';
    this.selectedVariantIdToAdd = '';
    this.draftItems.set([]);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  addItemToDraft(): void {
    if (!this.selectedVariantIdToAdd) return;

    // Check if already in draft
    if (this.draftItems().some(i => i.variantId === this.selectedVariantIdToAdd)) {
      this.notify.warning('This variant is already in the current audit draft.');
      return;
    }

    // Find variant details
    for (const p of this.products()) {
      const v = p.variants.find(varItem => varItem.id === this.selectedVariantIdToAdd);
      if (v) {
        this.draftItems.update(items => [
          ...items,
          {
            variantId: v.id,
            variantSku: v.sku,
            productName: p.name,
            sizeName: v.sizeName,
            colourName: v.colourName,
            previousStock: v.currentStock,
            newStock: v.currentStock,
            diff: 0,
            unitCost: v.purchasePrice
          }
        ]);
        break;
      }
    }

    this.selectedVariantIdToAdd = '';
  }

  onStockChange(item: AdjustmentDraftItem): void {
    item.diff = (Number(item.newStock) || 0) - item.previousStock;
  }

  removeItem(index: number): void {
    this.draftItems.update(items => items.filter((_, i) => i !== index));
  }

  netDifference(): number {
    return this.draftItems().reduce((sum, i) => sum + i.diff, 0);
  }

  saveAdjustment(): void {
    if (this.draftItems().length === 0) return;

    const req: CreateClothStockAdjustmentRequest = {
      reason: this.newReason,
      remarks: this.newRemarks,
      items: this.draftItems().map(i => ({
        clothProductVariantId: i.variantId,
        adjustedStock: Number(i.newStock) || 0
      }))
    };

    this.clothService.createAdjustment(req).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(
            'Physical Audit Posted',
            `Reconciliation [${res.data?.adjustmentNumber}] recorded. Balances updated.`
          );
          this.closeModal();
          this.loadAdjustments();
          this.loadLedger();
        } else {
          this.notify.error(res.message || 'Audit post failed');
        }
      },
      error: (err) => this.notify.error('Network Error', err.error?.message || err.message)
    });
  }

  getReasonClass(reason: string): string {
    const r = reason?.toLowerCase() || '';
    if (r.includes('damage')) return 'reason-damage';
    if (r.includes('shrinkage') || r.includes('theft')) return 'reason-shrinkage';
    if (r.includes('sample')) return 'reason-sample';
    return 'reason-reconcile';
  }

  getTxClass(tx: string): string {
    switch (tx?.toLowerCase()) {
      case 'boxunpacking': return 'tx-boxunpack';
      case 'boxpacking': return 'tx-boxpack';
      case 'adjustment': return 'tx-adj';
      case 'salepos': return 'tx-pos';
      default: return 'tx-adj';
    }
  }
}
