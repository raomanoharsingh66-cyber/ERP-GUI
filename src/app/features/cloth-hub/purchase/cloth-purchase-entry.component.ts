import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothPurchaseBill,
  ClothSupplier,
  ClothProductDetail,
  ClothBoxPack,
  CreateClothPurchaseBillRequest,
  CreateClothPurchaseBillItemRequest
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

interface DraftPurchaseItem {
  itemType: string;
  clothProductVariantId?: string;
  clothBoxPackId?: string;
  itemDescription: string;
  quantity: number;
  unitRate: number;
  gstRate: number;
  discountAmount: number;
  lineTotal: number;
}

@Component({
  selector: 'app-cloth-purchase-entry',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-purchase-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; PROCUREMENT & INWARD</span>
          </div>
          <h1 class="page-title mt-1">Purchase Bills & Goods Inward Entry</h1>
          <p class="page-subtitle">Inward loose garment variants and pre-packaged cartons, apply GST rates, and update showroom inventory balances in real time.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/purchase/returns" class="btn btn-secondary">
            <span>↩️ Purchase Returns</span>
          </a>
          <button (click)="openCreateModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>New Purchase & Inward</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Purchase Invoices</span>
          <span class="kpi-val text-white">{{ bills().length }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Purchased Pieces</span>
          <span class="kpi-val text-fuchsia">{{ totalPieces() }} <small class="unit">Pcs</small></span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Total Inward Value</span>
          <span class="kpi-val text-indigo">₹{{ totalBillsValue().toLocaleString('en-IN') }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Outstanding Balance Due</span>
          <span class="kpi-val text-rose">₹{{ totalPendingDue().toLocaleString('en-IN') }}</span>
        </div>
      </div>

      <!-- Filters Strip -->
      <div class="filter-strip mt-4">
        <div class="status-chips">
          <button
            class="chip-btn"
            [class.active]="selectedStatusFilter() === 'ALL'"
            (click)="selectedStatusFilter.set('ALL')">
            All Bills
          </button>
          <button
            class="chip-btn"
            [class.active]="selectedStatusFilter() === 'Unpaid'"
            (click)="selectedStatusFilter.set('Unpaid')">
            Unpaid (Due)
          </button>
          <button
            class="chip-btn"
            [class.active]="selectedStatusFilter() === 'PartiallyPaid'"
            (click)="selectedStatusFilter.set('PartiallyPaid')">
            Partially Paid
          </button>
          <button
            class="chip-btn"
            [class.active]="selectedStatusFilter() === 'Paid'"
            (click)="selectedStatusFilter.set('Paid')">
            Paid
          </button>
        </div>
      </div>

      <!-- Purchase Bills Table -->
      <div class="glass-card table-card mt-3">
        <div class="table-responsive">
          <table class="retail-table">
            <thead>
              <tr>
                <th>Bill #</th>
                <th>Supplier / Mill</th>
                <th>Supplier Inv #</th>
                <th>Bill Date</th>
                <th class="text-center">Total Pieces</th>
                <th class="text-right">Total (₹)</th>
                <th class="text-right">Balance Due (₹)</th>
                <th class="text-center">Inward Status</th>
                <th class="text-center">Payment Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let b of filteredBills()">
                <td class="font-mono text-fuchsia font-bold">{{ b.billNumber }}</td>
                <td class="text-white font-medium">
                  {{ b.supplierName }}
                  <div class="text-xs text-muted" *ngIf="b.supplierGstin">{{ b.supplierGstin }}</div>
                </td>
                <td class="font-mono">{{ b.supplierInvoiceNumber }}</td>
                <td class="text-xs text-muted">{{ b.billDate | date:'mediumDate' }}</td>
                <td class="text-center font-bold text-white">{{ b.totalPieces }}</td>
                <td class="text-right font-mono font-bold text-white">₹{{ b.totalAmount.toLocaleString('en-IN') }}</td>
                <td class="text-right font-mono font-bold" [ngClass]="b.balanceAmount > 0 ? 'text-rose' : 'text-emerald'">
                  ₹{{ b.balanceAmount.toLocaleString('en-IN') }}
                </td>
                <td class="text-center">
                  <span class="status-badge" [ngClass]="b.inwardStatus === 'Received' ? 'status-received' : 'status-pending'">
                    {{ b.inwardStatus }}
                  </span>
                </td>
                <td class="text-center">
                  <span class="status-badge" [ngClass]="getPaymentStatusClass(b.paymentStatus)">
                    {{ b.paymentStatus }}
                  </span>
                </td>
                <td class="text-right">
                  <button
                    *ngIf="b.balanceAmount > 0"
                    class="btn btn-xs btn-outline-fuchsia"
                    (click)="openPayModal(b)">
                    Pay Supplier
                  </button>
                  <span *ngIf="b.balanceAmount <= 0" class="text-xs text-emerald font-bold">
                    ✓ Cleared
                  </span>
                </td>
              </tr>

              <tr *ngIf="filteredBills().length === 0">
                <td colspan="10" class="text-center py-6 text-muted">No purchase bills found matching filter.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL 1: NEW PURCHASE INWARD ENTRY -->
      <div *ngIf="showCreateModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card wide-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>New Purchase Inward Entry</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <!-- Header Grid -->
            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">Supplier / Mill *</label>
                <select [(ngModel)]="newSupplierId" class="form-control">
                  <option value="" disabled>-- Select Supplier --</option>
                  <option *ngFor="let s of suppliers()" [value]="s.id">
                    {{ s.supplierName }} (Due: ₹{{ s.currentPayableBalance.toLocaleString('en-IN') }})
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Supplier Tax Invoice Number *</label>
                <input
                  type="text"
                  [(ngModel)]="newSupplierInvoiceNo"
                  class="form-control font-mono"
                  placeholder="e.g. INV-2026-9812" />
              </div>

              <div class="form-group">
                <label class="form-label">Inward Showroom Stock *</label>
                <select [(ngModel)]="newInwardStatus" class="form-control">
                  <option value="Received">Immediate Inward (Add Stock Now)</option>
                  <option value="Pending">Pending Goods Receipt</option>
                </select>
              </div>
            </div>

            <!-- Line Items Builder -->
            <div class="items-builder-container mt-3">
              <div class="builder-title-bar">
                <span class="font-bold text-white">Purchase Bill Line Items</span>
                <span class="text-xs text-muted">Add garment loose variants or intact box cartons.</span>
              </div>

              <!-- Add Row Selector -->
              <div class="add-row-strip">
                <div class="form-group" style="width: 140px;">
                  <label class="form-label">Item Type</label>
                  <select [(ngModel)]="addItemType" class="form-control">
                    <option value="VariantLoose">Loose Variant</option>
                    <option value="BoxPack">Box Carton</option>
                  </select>
                </div>

                <div class="form-group flex-1" *ngIf="addItemType === 'VariantLoose'">
                  <label class="form-label">Select Garment Variant</label>
                  <select [(ngModel)]="addSelectedVariantId" class="form-control">
                    <option value="" disabled>-- Select Garment Variant --</option>
                    <ng-container *ngFor="let p of products()">
                      <option *ngFor="let v of p.variants" [value]="v.id">
                        {{ p.name }} &bull; {{ v.sku }} ({{ v.sizeName }} / {{ v.colourName }})
                      </option>
                    </ng-container>
                  </select>
                </div>

                <div class="form-group flex-1" *ngIf="addItemType === 'BoxPack'">
                  <label class="form-label">Select Box / Pack Packaging</label>
                  <select [(ngModel)]="addSelectedBoxPackId" class="form-control">
                    <option value="" disabled>-- Select Box Format --</option>
                    <option *ngFor="let bp of boxPacks()" [value]="bp.id">
                      {{ bp.packName }} ({{ bp.packCode }} &bull; {{ bp.piecesPerPack }} pcs/box)
                    </option>
                  </select>
                </div>

                <div class="form-group" style="width: 80px;">
                  <label class="form-label">Qty</label>
                  <input type="number" min="1" [(ngModel)]="addQty" class="form-control text-center" />
                </div>

                <div class="form-group" style="width: 110px;">
                  <label class="form-label">Rate (₹)</label>
                  <input type="number" min="0" [(ngModel)]="addRate" class="form-control" />
                </div>

                <div class="form-group" style="width: 90px;">
                  <label class="form-label">GST %</label>
                  <select [(ngModel)]="addGstRate" class="form-control">
                    <option [ngValue]="5">5%</option>
                    <option [ngValue]="12">12%</option>
                    <option [ngValue]="0">0%</option>
                  </select>
                </div>

                <button class="btn btn-secondary btn-add-row" (click)="addRowToBill()">
                  + Add
                </button>
              </div>

              <!-- Added Items Table -->
              <div class="table-responsive mt-3" *ngIf="draftItems().length > 0">
                <table class="inner-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Description / SKU</th>
                      <th class="text-center">Qty</th>
                      <th class="text-right">Unit Rate</th>
                      <th class="text-right">GST %</th>
                      <th class="text-right">Line Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let item of draftItems(); let i = index">
                      <td>
                        <span class="type-pill" [ngClass]="item.itemType === 'BoxPack' ? 'box-pill' : 'variant-pill'">
                          {{ item.itemType === 'BoxPack' ? 'BOX' : 'PCS' }}
                        </span>
                      </td>
                      <td class="text-white">{{ item.itemDescription }}</td>
                      <td class="text-center font-bold">{{ item.quantity }}</td>
                      <td class="text-right">₹{{ item.unitRate }}</td>
                      <td class="text-right">{{ item.gstRate }}%</td>
                      <td class="text-right font-mono font-bold text-white">₹{{ item.lineTotal.toLocaleString('en-IN') }}</td>
                      <td>
                        <button class="btn-delete" (click)="removeRow(i)">✕</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div *ngIf="draftItems().length === 0" class="empty-items-box mt-2">
                <span>Add garments or box assortments using the controls above.</span>
              </div>
            </div>

            <!-- Financial Summary & Payment -->
            <div class="totals-and-payment-grid mt-4">
              <div class="payment-col">
                <div class="form-group mb-2">
                  <label class="form-label">Immediate Payment Made (₹)</label>
                  <input
                    type="number"
                    min="0"
                    [(ngModel)]="newPaidAmount"
                    class="form-control"
                    placeholder="0" />
                </div>
                <div class="form-group">
                  <label class="form-label">Invoice Remarks</label>
                  <textarea [(ngModel)]="newNotes" class="form-control" rows="2" placeholder="e.g. Festival stock dispatch"></textarea>
                </div>
              </div>

              <div class="totals-col">
                <div class="total-row">
                  <span>Subtotal:</span>
                  <span class="font-mono">₹{{ calculateSubtotal().toLocaleString('en-IN') }}</span>
                </div>
                <div class="total-row">
                  <span>GST Tax:</span>
                  <span class="font-mono">₹{{ calculateTax().toLocaleString('en-IN') }}</span>
                </div>
                <div class="total-row grand">
                  <span class="text-white font-bold">Total Bill:</span>
                  <span class="font-mono text-fuchsia font-bold">₹{{ calculateGrandTotal().toLocaleString('en-IN') }}</span>
                </div>
                <div class="total-row">
                  <span>Balance Due:</span>
                  <span class="font-mono text-rose font-bold">
                    ₹{{ Math.max(0, calculateGrandTotal() - newPaidAmount).toLocaleString('en-IN') }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="!newSupplierId || draftItems().length === 0"
              (click)="saveBill()">
              Post Purchase Bill & Inward
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL 2: RECORD SUPPLIER PAYMENT -->
      <div *ngIf="showPayModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Record Supplier Payment</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body" *ngIf="selectedBillForPay">
            <div class="info-strip mb-3">
              <div><strong>Supplier:</strong> {{ selectedBillForPay.supplierName }}</div>
              <div><strong>Bill Number:</strong> {{ selectedBillForPay.billNumber }}</div>
              <div><strong>Balance Outstanding:</strong> ₹{{ selectedBillForPay.balanceAmount.toLocaleString('en-IN') }}</div>
            </div>

            <div class="form-group mb-3">
              <label class="form-label">Payment Amount (₹) *</label>
              <input
                type="number"
                min="1"
                [max]="selectedBillForPay.balanceAmount"
                [(ngModel)]="payAmount"
                class="form-control font-bold" />
            </div>

            <div class="form-group mb-3">
              <label class="form-label">Payment Mode *</label>
              <select [(ngModel)]="payMode" class="form-control">
                <option value="Bank Transfer">NEFT / RTGS Bank Transfer</option>
                <option value="UPI">UPI Payment</option>
                <option value="Cheque">Bank Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            <div class="form-group mb-3">
              <label class="form-label">Transaction Reference #</label>
              <input
                type="text"
                [(ngModel)]="payRefNumber"
                class="form-control font-mono"
                placeholder="e.g. UTR-98218731" />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="payAmount <= 0"
              (click)="executePayment()">
              Confirm Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-purchase-page {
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

    /* Filter Strip */
    .filter-strip {
      display: flex;
      gap: 0.5rem;
    }

    .chip-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      border-radius: 999px;
      padding: 0.35rem 0.85rem;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .chip-btn.active, .chip-btn:hover {
      background: rgba(236, 72, 153, 0.15);
      border-color: rgba(236, 72, 153, 0.4);
      color: #f472b6;
    }

    /* Table */
    .table-card {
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

    .status-badge {
      font-size: 0.7rem;
      font-weight: 600;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
    }

    .status-received { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .status-pending { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
    .status-paid { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .status-partiallypaid { background: rgba(59, 130, 246, 0.15); color: #60a5fa; }
    .status-unpaid { background: rgba(244, 63, 94, 0.15); color: #f43f5e; }

    /* Builder Box */
    .items-builder-container {
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 10px;
      padding: 1rem;
    }

    .builder-title-bar {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.75rem;
    }

    .add-row-strip {
      display: flex;
      gap: 0.65rem;
      align-items: flex-end;
    }

    .flex-1 { flex: 1; }

    .btn-add-row { height: 38px; }

    .inner-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.8rem;
    }

    .inner-table th {
      padding: 0.55rem 0.75rem;
      background: rgba(0, 0, 0, 0.4);
      color: #94a3b8;
      font-size: 0.72rem;
      text-transform: uppercase;
    }

    .inner-table td {
      padding: 0.55rem 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }

    .type-pill {
      font-size: 0.68rem;
      font-weight: 700;
      padding: 0.1rem 0.35rem;
      border-radius: 4px;
    }

    .variant-pill { background: rgba(99, 102, 241, 0.2); color: #a5b4fc; }
    .box-pill { background: rgba(236, 72, 153, 0.2); color: #f472b6; }

    .btn-delete {
      background: transparent;
      border: none;
      color: #f43f5e;
      cursor: pointer;
      font-weight: 700;
    }

    .empty-items-box {
      text-align: center;
      padding: 1.5rem;
      color: #64748b;
      font-size: 0.85rem;
    }

    /* Totals */
    .totals-and-payment-grid {
      display: grid;
      grid-template-columns: 1fr 280px;
      gap: 1.5rem;
    }

    .totals-col {
      background: rgba(0, 0, 0, 0.25);
      border-radius: 8px;
      padding: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      font-size: 0.85rem;
    }

    .total-row {
      display: flex;
      justify-content: space-between;
      color: #cbd5e1;
    }

    .total-row.grand {
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding: 0.4rem 0;
      font-size: 0.95rem;
    }

    .info-strip {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 0.75rem;
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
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

    .wide-modal { max-width: 880px; }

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

    .form-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.85rem; }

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

    .btn-outline-fuchsia {
      background: rgba(236, 72, 153, 0.1);
      border: 1px solid rgba(236, 72, 153, 0.35);
      color: #f472b6;
    }

    .btn-outline-fuchsia:hover { background: rgba(236, 72, 153, 0.2); color: #ffffff; }

    .mt-1 { margin-top: 0.25rem; }
    .mt-2 { margin-top: 0.5rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1rem; }
    .mb-2 { margin-bottom: 0.5rem; }
    .mb-3 { margin-bottom: 0.75rem; }
    .text-white { color: #ffffff; }
    .text-fuchsia { color: #f472b6; }
    .text-indigo { color: #a5b4fc; }
    .text-rose { color: #f43f5e; }
    .text-emerald { color: #34d399; }
    .text-muted { color: #94a3b8; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
  `]
})
export class ClothPurchaseEntryComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  bills = signal<ClothPurchaseBill[]>([]);
  suppliers = signal<ClothSupplier[]>([]);
  products = signal<ClothProductDetail[]>([]);
  boxPacks = signal<ClothBoxPack[]>([]);
  selectedStatusFilter = signal<string>('ALL');

  // Modals
  showCreateModal = signal(false);
  showPayModal = signal(false);

  // New Bill Model
  newSupplierId = '';
  newSupplierInvoiceNo = '';
  newInwardStatus = 'Received';
  newPaidAmount = 0;
  newNotes = '';
  draftItems = signal<DraftPurchaseItem[]>([]);

  // Add Item Inputs
  addItemType = 'VariantLoose';
  addSelectedVariantId = '';
  addSelectedBoxPackId = '';
  addQty = 10;
  addRate = 650;
  addGstRate = 5;

  // Pay Model
  selectedBillForPay: ClothPurchaseBill | null = null;
  payAmount = 0;
  payMode = 'Bank Transfer';
  payRefNumber = '';

  protected readonly Math = Math;

  ngOnInit(): void {
    this.loadBills();
    this.loadSuppliers();
    this.loadProducts();
    this.loadBoxPacks();
  }

  loadBills(): void {
    this.clothService.getPurchaseBills().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.bills.set(res.data);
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

  loadBoxPacks(): void {
    this.clothService.getBoxPacks().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.boxPacks.set(res.data);
        }
      }
    });
  }

  filteredBills(): ClothPurchaseBill[] {
    const f = this.selectedStatusFilter();
    if (f === 'ALL') return this.bills();
    return this.bills().filter(b => b.paymentStatus === f);
  }

  totalPieces(): number {
    return this.bills().reduce((sum, b) => sum + b.totalPieces, 0);
  }

  totalBillsValue(): number {
    return this.bills().reduce((sum, b) => sum + b.totalAmount, 0);
  }

  totalPendingDue(): number {
    return this.bills().reduce((sum, b) => sum + b.balanceAmount, 0);
  }

  getPaymentStatusClass(status: string): string {
    switch (status) {
      case 'Paid': return 'status-paid';
      case 'PartiallyPaid': return 'status-partiallypaid';
      default: return 'status-unpaid';
    }
  }

  openCreateModal(): void {
    this.newSupplierId = this.suppliers()[0]?.id || '';
    this.newSupplierInvoiceNo = `INV-${Math.floor(10000 + Math.random() * 90000)}`;
    this.newInwardStatus = 'Received';
    this.newPaidAmount = 0;
    this.newNotes = '';
    this.draftItems.set([]);

    this.addItemType = 'VariantLoose';
    this.addQty = 10;
    this.addRate = 650;
    this.addGstRate = 5;

    this.showCreateModal.set(true);
  }

  addRowToBill(): void {
    let desc = '';
    let variantId: string | undefined = undefined;
    let boxPackId: string | undefined = undefined;

    if (this.addItemType === 'VariantLoose') {
      if (!this.addSelectedVariantId) {
        this.notify.warning('Please select a garment variant.');
        return;
      }
      for (const p of this.products()) {
        const v = p.variants.find(varItem => varItem.id === this.addSelectedVariantId);
        if (v) {
          desc = `${p.name} - ${v.sizeName}/${v.colourName} (${v.sku})`;
          variantId = v.id;
          break;
        }
      }
    } else {
      if (!this.addSelectedBoxPackId) {
        this.notify.warning('Please select a box pack format.');
        return;
      }
      const bp = this.boxPacks().find(b => b.id === this.addSelectedBoxPackId);
      if (bp) {
        desc = `${bp.packName} (${bp.packCode})`;
        boxPackId = bp.id;
      }
    }

    const sub = this.addQty * this.addRate;
    const tax = sub * (this.addGstRate / 100);
    const lineTotal = sub + tax;

    this.draftItems.update(items => [
      ...items,
      {
        itemType: this.addItemType,
        clothProductVariantId: variantId,
        clothBoxPackId: boxPackId,
        itemDescription: desc,
        quantity: Number(this.addQty),
        unitRate: Number(this.addRate),
        gstRate: Number(this.addGstRate),
        discountAmount: 0,
        lineTotal: lineTotal
      }
    ]);
  }

  removeRow(index: number): void {
    this.draftItems.update(items => items.filter((_, i) => i !== index));
  }

  calculateSubtotal(): number {
    return this.draftItems().reduce((sum, item) => sum + (item.quantity * item.unitRate), 0);
  }

  calculateTax(): number {
    return this.draftItems().reduce((sum, item) => sum + ((item.quantity * item.unitRate) * (item.gstRate / 100)), 0);
  }

  calculateGrandTotal(): number {
    return this.calculateSubtotal() + this.calculateTax();
  }

  saveBill(): void {
    if (!this.newSupplierId || this.draftItems().length === 0) return;

    const req: CreateClothPurchaseBillRequest = {
      clothSupplierId: this.newSupplierId,
      supplierInvoiceNumber: this.newSupplierInvoiceNo.trim(),
      billDate: new Date().toISOString(),
      inwardStatus: this.newInwardStatus,
      discountAmount: 0,
      paidAmount: Number(this.newPaidAmount) || 0,
      notes: this.newNotes?.trim(),
      items: this.draftItems().map(i => ({
        itemType: i.itemType,
        clothProductVariantId: i.clothProductVariantId,
        clothBoxPackId: i.clothBoxPackId,
        itemDescription: i.itemDescription,
        quantity: i.quantity,
        unitRate: i.unitRate,
        gstRate: i.gstRate,
        discountAmount: 0
      }))
    };

    this.clothService.createPurchaseBill(req).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(
            'Purchase Bill Inwarded',
            `Bill [${res.data?.billNumber}] registered. Showroom stock updated!`
          );
          this.closeModals();
          this.loadBills();
        } else {
          this.notify.error(res.message || 'Failed to save purchase bill');
        }
      },
      error: (err) => this.notify.error('Network Error', err.error?.message || err.message)
    });
  }

  openPayModal(bill: ClothPurchaseBill): void {
    this.selectedBillForPay = bill;
    this.payAmount = bill.balanceAmount;
    this.payMode = 'Bank Transfer';
    this.payRefNumber = `TXN-${Math.floor(100000 + Math.random() * 900000)}`;
    this.showPayModal.set(true);
  }

  executePayment(): void {
    if (!this.selectedBillForPay) return;

    this.clothService.recordSupplierPayment(this.selectedBillForPay.id, {
      amount: Number(this.payAmount),
      paymentMode: this.payMode,
      referenceNumber: this.payRefNumber,
      notes: 'Supplier payment via Cloth Hub'
    }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success('Payment Recorded', `₹${this.payAmount} credited to ${this.selectedBillForPay?.supplierName}.`);
          this.closeModals();
          this.loadBills();
        } else {
          this.notify.error(res.message || 'Payment failed');
        }
      },
      error: (err) => this.notify.error('Network Error', err.error?.message || err.message)
    });
  }

  closeModals(): void {
    this.showCreateModal.set(false);
    this.showPayModal.set(false);
    this.selectedBillForPay = null;
  }
}
