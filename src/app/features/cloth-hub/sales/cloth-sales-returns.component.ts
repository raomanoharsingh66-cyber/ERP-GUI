import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothSalesReturn,
  ClothSalesReturnSummary,
  ClothPosLookupItem,
  CreateClothSalesReturnRequest,
  CreateClothReturnItemInput
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

interface ReturnItemDraft {
  variantId: string;
  itemDescription: string;
  sku: string;
  sizeName: string;
  colourName: string;
  quantity: number;
  unitPrice: number;
  condition: string;
}

interface ReplacementItemDraft {
  variantId: string;
  itemDescription: string;
  sku: string;
  sizeName: string;
  colourName: string;
  maxStock: number;
  quantity: number;
  unitPrice: number;
}

@Component({
  selector: 'app-cloth-sales-returns',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="returns-page animate-fade-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; AFTER-SALES SERVICE</span>
          </div>
          <h1 class="page-title mt-1">Garment Exchanges & Returns Desk</h1>
          <p class="page-subtitle">Process size/colour garment exchanges, restore resaleable stock, calculate price differentials, and issue credit notes.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/sales/pos" class="btn btn-secondary">
            <span>⚡ POS Terminal</span>
          </a>
          <button (click)="openProcessModal()" class="btn btn-primary">
            <span>🔄 New Return / Exchange</span>
          </button>
        </div>
      </div>

      <!-- KPI Metrics Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-blue">🔄</div>
          <div class="kpi-body">
            <span class="kpi-label">Size/Colour Exchanges</span>
            <div class="kpi-value text-blue">{{ summary()?.totalExchangesCount || 0 }}</div>
            <span class="kpi-sub">{{ summary()?.todayExchangesCount || 0 }} exchanges today</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-purple">↩️</div>
          <div class="kpi-body">
            <span class="kpi-label">Customer Returns</span>
            <div class="kpi-value text-purple">{{ summary()?.totalReturnsCount || 0 }}</div>
            <span class="kpi-sub">{{ summary()?.todayReturnsCount || 0 }} returns today</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-emerald">💳</div>
          <div class="kpi-body">
            <span class="kpi-label">Credit Notes Issued</span>
            <div class="kpi-value text-emerald">{{ summary()?.totalCreditNotesIssued || 0 }}</div>
            <span class="kpi-sub">Store credit vouchers</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-amber">🏷️</div>
          <div class="kpi-body">
            <span class="kpi-label">Total Returned Value</span>
            <div class="kpi-value text-amber">₹{{ summary()?.totalReturnedAmount || 0 | number:'1.2-2' }}</div>
            <span class="kpi-sub">Cumulative merchandise value</span>
          </div>
        </div>
      </div>

      <!-- Filter & Search Toolbar -->
      <div class="glass-card filter-toolbar">
        <div class="search-wrap">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            class="form-input search-input"
            placeholder="Search return #, bill #, customer name, credit note #..."
            [(ngModel)]="searchTerm"
            (input)="onFilterChange()"
          />
        </div>

        <div class="type-filter-group">
          <button
            class="filter-chip"
            [class.active]="selectedType === 'all'"
            (click)="setTypeFilter('all')"
          >
            All Actions
          </button>
          <button
            class="filter-chip"
            [class.active]="selectedType === 'Exchange'"
            (click)="setTypeFilter('Exchange')"
          >
            Exchanges Only
          </button>
          <button
            class="filter-chip"
            [class.active]="selectedType === 'Return'"
            (click)="setTypeFilter('Return')"
          >
            Pure Returns Only
          </button>
        </div>
      </div>

      <!-- Returns List Table -->
      <div class="glass-card table-card">
        <div class="table-responsive" *ngIf="!isLoading(); else loadingTpl">
          <table class="data-table" *ngIf="returns().length > 0; else noReturnsTpl">
            <thead>
              <tr>
                <th>Voucher #</th>
                <th>Date</th>
                <th>Type</th>
                <th>Original Invoice</th>
                <th>Customer</th>
                <th>Reason</th>
                <th class="text-right">Return Val</th>
                <th class="text-right">Exchange Val</th>
                <th class="text-right">Net Diff</th>
                <th>Settlement</th>
                <th class="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let ret of returns()">
                <td>
                  <span class="font-bold text-primary">{{ ret.returnNumber }}</span>
                  <div class="text-xs text-muted" *ngIf="ret.creditNoteNumber">
                    CN: {{ ret.creditNoteNumber }}
                  </div>
                </td>
                <td class="text-muted text-sm">
                  {{ ret.returnDate | date:'dd MMM yyyy' }}
                </td>
                <td>
                  <span
                    class="type-badge"
                    [class.exchange]="ret.returnType === 'Exchange'"
                    [class.pure-return]="ret.returnType === 'Return'"
                  >
                    {{ ret.returnType }}
                  </span>
                </td>
                <td>
                  <span class="text-sm font-mono">{{ ret.originalInvoiceNumber || '—' }}</span>
                </td>
                <td>
                  <span class="font-medium text-white">{{ ret.customerName }}</span>
                  <div class="text-xs text-muted" *ngIf="ret.customerPhone">{{ ret.customerPhone }}</div>
                </td>
                <td>
                  <span class="reason-pill">{{ ret.reason }}</span>
                </td>
                <td class="text-right text-muted">
                  ₹{{ ret.totalReturnAmount | number:'1.2-2' }}
                </td>
                <td class="text-right text-muted">
                  ₹{{ ret.totalExchangeAmount | number:'1.2-2' }}
                </td>
                <td class="text-right">
                  <span
                    class="diff-badge font-bold"
                    [class.diff-zero]="ret.netDifference === 0"
                    [class.diff-pos]="ret.netDifference > 0"
                    [class.diff-neg]="ret.netDifference < 0"
                  >
                    {{ ret.netDifference === 0 ? '₹0 (Even)' : (ret.netDifference > 0 ? '+₹' + (ret.netDifference | number:'1.2-2') : '-₹' + (-ret.netDifference | number:'1.2-2')) }}
                  </span>
                </td>
                <td>
                  <span class="settle-badge">{{ ret.settlementMode }}</span>
                </td>
                <td class="text-center">
                  <button class="btn-icon" (click)="viewDetails(ret)" title="View Details">👁️</button>
                </td>
              </tr>
            </tbody>
          </table>

          <ng-template #noReturnsTpl>
            <div class="empty-state">
              <span class="empty-icon">🔄</span>
              <h3>No Returns or Exchanges Recorded</h3>
              <p>When customers exchange garment sizes or return apparel, records will appear here.</p>
              <button class="btn btn-primary mt-2" (click)="openProcessModal()">
                <span>Record Return / Exchange</span>
              </button>
            </div>
          </ng-template>
        </div>

        <ng-template #loadingTpl>
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Loading returns register...</span>
          </div>
        </ng-template>
      </div>

      <!-- PROCESS RETURN / EXCHANGE MODAL -->
      <div class="modal-backdrop" *ngIf="showProcessModal()">
        <div class="modal-card process-modal animate-scale-up">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">Garment Return & Exchange Desk</h3>
              <p class="modal-subtitle">Process size/colour swap or merchandise return, inspect condition, and adjust store stock.</p>
            </div>
            <button class="modal-close" (click)="showProcessModal.set(false)">✕</button>
          </div>

          <div class="modal-body">
            <!-- Mode Switcher -->
            <div class="mode-tabs">
              <button
                type="button"
                class="mode-tab"
                [class.active]="draftReturnType === 'Exchange'"
                (click)="setDraftReturnType('Exchange')"
              >
                🔄 Size / Colour Exchange
              </button>
              <button
                type="button"
                class="mode-tab"
                [class.active]="draftReturnType === 'Return'"
                (click)="setDraftReturnType('Return')"
              >
                ↩️ Merchandise Return (Refund / Credit)
              </button>
            </div>

            <!-- Customer & Invoice Link -->
            <div class="grid-form-row mt-3">
              <div class="form-group">
                <label class="form-label">Customer Name</label>
                <input type="text" class="form-input" [(ngModel)]="draftCustomerName" placeholder="Customer Name" />
              </div>
              <div class="form-group">
                <label class="form-label">Customer Mobile</label>
                <input type="tel" class="form-input" [(ngModel)]="draftCustomerPhone" placeholder="10-digit mobile" />
              </div>
              <div class="form-group">
                <label class="form-label">Original Invoice # (Optional)</label>
                <input type="text" class="form-input" [(ngModel)]="draftOriginalInvoice" placeholder="e.g. POS-20261002-0001" />
              </div>
              <div class="form-group">
                <label class="form-label">Reason</label>
                <select class="form-select" [(ngModel)]="draftReason">
                  <option value="Size Issue">Size Issue (Wrong Fit)</option>
                  <option value="Colour Mismatch">Colour Mismatch</option>
                  <option value="Defective Fabric">Defective / Damaged Fabric</option>
                  <option value="Customer Changed Mind">Customer Changed Mind</option>
                  <option value="Gift Return">Gift Return</option>
                </select>
              </div>
            </div>

            <!-- SECTION 1: ITEMS BEING RETURNED -->
            <div class="panel-section return-panel mt-3">
              <div class="panel-header">
                <h4 class="panel-title text-purple">
                  <span>📥 Returned Garment(s)</span>
                  <span class="sub-pill">Items customer brought back</span>
                </h4>
                <div class="variant-picker-wrap">
                  <select class="form-select variant-select" #retSelect (change)="addReturnVariant(retSelect.value); retSelect.value=''">
                    <option value="">+ Select Returned Garment Style...</option>
                    <option *ngFor="let item of catalogueItems()" [value]="item.variantId">
                      {{ item.productName }} — Size: {{ item.sizeName }}, Col: {{ item.colourName }} (₹{{ item.sellingPrice }})
                    </option>
                  </select>
                </div>
              </div>

              <div class="items-draft-table" *ngIf="returnItems().length > 0; else noRetItemsTpl">
                <div class="draft-row" *ngFor="let item of returnItems(); let i = index">
                  <div class="draft-desc">
                    <strong>{{ item.itemDescription }}</strong>
                    <div class="text-xs font-mono text-muted">{{ item.sku }}</div>
                  </div>
                  <div class="draft-qty">
                    <input type="number" min="1" [(ngModel)]="item.quantity" (input)="recalcTotals()" class="sm-input" />
                    <span class="text-xs">Pcs</span>
                  </div>
                  <div class="draft-rate">
                    <span>₹</span>
                    <input type="number" min="0" [(ngModel)]="item.unitPrice" (input)="recalcTotals()" class="sm-input" />
                  </div>
                  <div class="draft-cond">
                    <select class="sm-select" [(ngModel)]="item.condition">
                      <option value="Fresh / Resaleable">Fresh / Resaleable (Restores Stock)</option>
                      <option value="Damaged / Defective">Damaged / Defective (Quarantines)</option>
                    </select>
                  </div>
                  <div class="draft-total font-bold text-purple">
                    ₹{{ (item.quantity * item.unitPrice) | number:'1.2-2' }}
                  </div>
                  <button class="btn-remove" (click)="removeReturnItem(i)">✕</button>
                </div>
              </div>
              <ng-template #noRetItemsTpl>
                <div class="empty-draft-prompt">Please select a returned garment from the dropdown above.</div>
              </ng-template>
            </div>

            <!-- SECTION 2: REPLACEMENT ITEMS (ONLY IF EXCHANGE) -->
            <div class="panel-section exchange-panel mt-3" *ngIf="draftReturnType === 'Exchange'">
              <div class="panel-header">
                <h4 class="panel-title text-blue">
                  <span>📤 Replacement Garment(s)</span>
                  <span class="sub-pill">New size or colour chosen by customer</span>
                </h4>
                <div class="variant-picker-wrap">
                  <select class="form-select variant-select" #excSelect (change)="addExchangeVariant(excSelect.value); excSelect.value=''">
                    <option value="">+ Select Replacement Garment...</option>
                    <option *ngFor="let item of catalogueItems()" [value]="item.variantId">
                      {{ item.productName }} — Size: {{ item.sizeName }}, Col: {{ item.colourName }} [Stock: {{ item.currentStock }}] (₹{{ item.sellingPrice }})
                    </option>
                  </select>
                </div>
              </div>

              <div class="items-draft-table" *ngIf="exchangeItems().length > 0; else noExcItemsTpl">
                <div class="draft-row" *ngFor="let item of exchangeItems(); let i = index">
                  <div class="draft-desc">
                    <strong>{{ item.itemDescription }}</strong>
                    <div class="text-xs font-mono text-muted">{{ item.sku }} &bull; Available: {{ item.maxStock }} pcs</div>
                  </div>
                  <div class="draft-qty">
                    <input type="number" min="1" [max]="item.maxStock" [(ngModel)]="item.quantity" (input)="recalcTotals()" class="sm-input" />
                    <span class="text-xs">Pcs</span>
                  </div>
                  <div class="draft-rate">
                    <span>₹</span>
                    <input type="number" min="0" [(ngModel)]="item.unitPrice" (input)="recalcTotals()" class="sm-input" />
                  </div>
                  <div class="draft-total font-bold text-blue">
                    ₹{{ (item.quantity * item.unitPrice) | number:'1.2-2' }}
                  </div>
                  <button class="btn-remove" (click)="removeExchangeItem(i)">✕</button>
                </div>
              </div>
              <ng-template #noExcItemsTpl>
                <div class="empty-draft-prompt">Please select the new replacement garment above.</div>
              </ng-template>
            </div>

            <!-- SECTION 3: DIFFERENTIAL SETTLEMENT SUMMARY -->
            <div class="settlement-summary-box mt-3">
              <div class="diff-grid">
                <div class="diff-card">
                  <span class="diff-label">Returned Garment Value</span>
                  <span class="diff-num text-purple">₹{{ totalReturnAmount() | number:'1.2-2' }}</span>
                </div>
                <div class="diff-card" *ngIf="draftReturnType === 'Exchange'">
                  <span class="diff-label">Replacement Garment Value</span>
                  <span class="diff-num text-blue">₹{{ totalExchangeAmount() | number:'1.2-2' }}</span>
                </div>
                <div class="diff-card net-card">
                  <span class="diff-label">Net Balance Differential</span>
                  <div class="net-value font-bold" [class.text-emerald]="netDifference() > 0" [class.text-amber]="netDifference() < 0">
                    <span *ngIf="netDifference() === 0">₹0.00 (Even Swap)</span>
                    <span *ngIf="netDifference() > 0">Customer to Pay: +₹{{ netDifference() | number:'1.2-2' }}</span>
                    <span *ngIf="netDifference() < 0">Store to Refund / Credit: ₹{{ -netDifference() | number:'1.2-2' }}</span>
                  </div>
                </div>
              </div>

              <!-- Settlement Mode -->
              <div class="form-group mt-3">
                <label class="form-label">Settlement Mode</label>
                <div class="settle-options">
                  <label class="radio-label" *ngIf="netDifference() === 0">
                    <input type="radio" [(ngModel)]="draftSettlementMode" value="Even" />
                    <span>Even Exchange (No cash exchanged)</span>
                  </label>
                  <label class="radio-label" *ngIf="netDifference() > 0">
                    <input type="radio" [(ngModel)]="draftSettlementMode" value="Cash" />
                    <span>Customer Paid Cash</span>
                  </label>
                  <label class="radio-label" *ngIf="netDifference() > 0">
                    <input type="radio" [(ngModel)]="draftSettlementMode" value="UPI" />
                    <span>Customer Paid UPI / QR</span>
                  </label>
                  <label class="radio-label" *ngIf="netDifference() > 0">
                    <input type="radio" [(ngModel)]="draftSettlementMode" value="Card" />
                    <span>Customer Paid Card</span>
                  </label>
                  <label class="radio-label" *ngIf="netDifference() < 0">
                    <input type="radio" [(ngModel)]="draftSettlementMode" value="CreditNote" />
                    <span>Issue Store Credit Note (CN)</span>
                  </label>
                  <label class="radio-label" *ngIf="netDifference() < 0">
                    <input type="radio" [(ngModel)]="draftSettlementMode" value="Cash" />
                    <span>Cash Refund</span>
                  </label>
                </div>
              </div>

              <div class="form-group mt-2">
                <label class="form-label">Internal Remarks (Optional)</label>
                <input type="text" class="form-input" [(ngModel)]="draftRemarks" placeholder="e.g. Swapped size 38 for 40; customer verified tag intact." />
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showProcessModal.set(false)">Cancel</button>
            <button
              class="btn btn-primary btn-lg"
              [disabled]="isSubmitting() || returnItems().length === 0 || (draftReturnType === 'Exchange' && exchangeItems().length === 0)"
              (click)="submitReturnOrExchange()"
            >
              <span *ngIf="!isSubmitting()">Process {{ draftReturnType }} & Print Voucher</span>
              <span *ngIf="isSubmitting()">Processing Transaction...</span>
            </button>
          </div>
        </div>
      </div>

      <!-- TRANSACTION VOUCHER / PRINT MODAL -->
      <div class="modal-backdrop" *ngIf="selectedReturn()">
        <div class="modal-card voucher-modal animate-scale-up">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">Exchange / Return Voucher</h3>
              <p class="modal-subtitle">{{ selectedReturn()?.returnNumber }} &bull; {{ selectedReturn()?.returnDate | date:'dd MMM yyyy, HH:mm' }}</p>
            </div>
            <button class="modal-close" (click)="selectedReturn.set(null)">✕</button>
          </div>

          <div class="modal-body printable-voucher">
            <div class="voucher-box">
              <div class="text-center">
                <h3 class="store-name">CLOTH HUB FASHION RETAIL</h3>
                <p class="text-xs text-muted">Exchange & Return Merchandise Slip</p>
                <div class="divider-dashed"></div>
              </div>

              <div class="meta-row">
                <div><strong>Voucher #:</strong> {{ selectedReturn()?.returnNumber }}</div>
                <div><strong>Date:</strong> {{ selectedReturn()?.returnDate | date:'dd MMM yyyy' }}</div>
                <div><strong>Customer:</strong> {{ selectedReturn()?.customerName }}</div>
                <div><strong>Original Inv:</strong> {{ selectedReturn()?.originalInvoiceNumber || 'N/A' }}</div>
                <div><strong>Type:</strong> {{ selectedReturn()?.returnType }}</div>
                <div><strong>Settlement:</strong> {{ selectedReturn()?.settlementMode }}</div>
              </div>

              <div *ngIf="selectedReturn()?.creditNoteNumber" class="credit-banner">
                <span>CREDIT NOTE ISSUED:</span>
                <strong>{{ selectedReturn()?.creditNoteNumber }}</strong>
                <span class="text-xs">(Can be redeemed on next apparel purchase)</span>
              </div>

              <h4 class="mt-3 text-sm font-bold">Transaction Breakdown:</h4>
              <table class="receipt-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Garment</th>
                    <th>Size/Col</th>
                    <th class="text-right">Qty</th>
                    <th class="text-right">Rate</th>
                    <th class="text-right">Line</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let it of selectedReturn()?.items">
                    <td>
                      <span class="action-tag" [class.ret]="it.itemAction === 'Return'" [class.exc]="it.itemAction === 'Replacement'">
                        {{ it.itemAction === 'Return' ? 'Returned' : 'Issued' }}
                      </span>
                    </td>
                    <td>{{ it.itemDescription }}</td>
                    <td>{{ it.sizeName }} / {{ it.colourName }}</td>
                    <td class="text-right">{{ it.quantity }}</td>
                    <td class="text-right">₹{{ it.unitPrice | number:'1.2-2' }}</td>
                    <td class="text-right font-bold">₹{{ it.lineTotal | number:'1.2-2' }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="divider-dashed"></div>

              <div class="totals-block">
                <div class="tot-line">
                  <span>Return Value:</span>
                  <span>₹{{ selectedReturn()?.totalReturnAmount | number:'1.2-2' }}</span>
                </div>
                <div class="tot-line" *ngIf="selectedReturn()?.returnType === 'Exchange'">
                  <span>Exchange Value:</span>
                  <span>₹{{ selectedReturn()?.totalExchangeAmount | number:'1.2-2' }}</span>
                </div>
                <div class="divider-solid"></div>
                <div class="tot-line font-bold">
                  <span>Net Difference:</span>
                  <span>₹{{ selectedReturn()?.netDifference | number:'1.2-2' }}</span>
                </div>
              </div>

              <div class="text-center mt-3 text-xs text-muted">
                Authorized Signatory &bull; Cloth Hub Counter
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="selectedReturn.set(null)">Close</button>
            <button class="btn btn-primary" (click)="triggerPrint()">🖨️ Print Slip</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .returns-page {
      padding: 24px;
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
      gap: 16px;
    }

    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(236, 72, 153, 0.12);
      border: 1px solid rgba(236, 72, 153, 0.25);
      color: #f472b6;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .pill-dot { width: 6px; height: 6px; background: #f472b6; border-radius: 50%; }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #f8fafc; margin: 0; }
    .page-subtitle { color: #94a3b8; font-size: 0.88rem; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 12px; }

    /* KPI STRIP */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .kpi-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .kpi-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
    }

    .bg-blue { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .bg-purple { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
    .bg-emerald { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .bg-amber { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }

    .kpi-label { font-size: 0.75rem; color: #94a3b8; font-weight: 500; }
    .kpi-value { font-size: 1.4rem; font-weight: 800; line-height: 1.2; margin: 2px 0; }
    .kpi-sub { font-size: 0.72rem; color: #64748b; }

    .text-blue { color: #38bdf8; }
    .text-purple { color: #c084fc; }
    .text-emerald { color: #34d399; }
    .text-amber { color: #fbbf24; }

    /* FILTER TOOLBAR */
    .filter-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      margin-bottom: 20px;
      gap: 16px;
      flex-wrap: wrap;
    }

    .search-wrap { position: relative; flex: 1; max-width: 440px; }
    .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 0.9rem; opacity: 0.6; }
    .search-input { width: 100%; padding-left: 36px; height: 38px; background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: #fff; }

    .type-filter-group { display: flex; gap: 8px; }

    .filter-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .filter-chip.active {
      background: #4f46e5;
      border-color: #6366f1;
      color: #fff;
      font-weight: 600;
    }

    /* TABLE */
    .table-card { border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); overflow: hidden; }
    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    .data-table th { padding: 12px 16px; background: rgba(15, 23, 42, 0.5); color: #94a3b8; font-weight: 600; text-align: left; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); vertical-align: middle; }

    .type-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.72rem;
      font-weight: 700;
    }

    .type-badge.exchange { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .type-badge.pure-return { background: rgba(168, 85, 247, 0.15); color: #c084fc; }

    .reason-pill {
      background: rgba(255, 255, 255, 0.06);
      color: #cbd5e1;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 0.72rem;
    }

    .diff-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 0.75rem;
    }

    .diff-zero { background: rgba(255, 255, 255, 0.08); color: #94a3b8; }
    .diff-pos { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .diff-neg { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }

    .settle-badge {
      background: rgba(255, 255, 255, 0.06);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.72rem;
      color: #cbd5e1;
    }

    .btn-icon { background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
    .btn-icon:hover { background: rgba(255, 255, 255, 0.15); }

    /* MODAL */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 16px;
    }

    .modal-card {
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 14px;
      width: 100%;
      max-width: 820px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.6);
      overflow: hidden;
    }

    .voucher-modal { max-width: 520px; }

    .modal-header {
      padding: 16px 22px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .modal-title { margin: 0; font-size: 1.25rem; color: #fff; }
    .modal-subtitle { margin: 2px 0 0; font-size: 0.78rem; color: #94a3b8; }
    .modal-close { background: none; border: none; color: #94a3b8; font-size: 1.2rem; cursor: pointer; }

    .modal-body {
      padding: 18px 22px;
      overflow-y: auto;
    }

    .mode-tabs {
      display: flex;
      gap: 10px;
    }

    .mode-tab {
      flex: 1;
      padding: 10px;
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: #94a3b8;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .mode-tab.active {
      background: rgba(99, 102, 241, 0.2);
      border-color: #6366f1;
      color: #818cf8;
    }

    .grid-form-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
    }

    .form-group label {
      display: block;
      font-size: 0.72rem;
      color: #94a3b8;
      margin-bottom: 4px;
    }

    .form-input, .form-select {
      width: 100%;
      height: 34px;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      color: #fff;
      padding: 0 8px;
      font-size: 0.82rem;
    }

    .form-input:focus, .form-select:focus { border-color: #6366f1; outline: none; }

    .panel-section {
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 10px;
      padding: 12px;
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      gap: 12px;
    }

    .panel-title {
      margin: 0;
      font-size: 0.88rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .sub-pill {
      font-size: 0.68rem;
      color: #94a3b8;
      font-weight: normal;
    }

    .variant-picker-wrap {
      flex: 1;
      max-width: 360px;
    }

    .items-draft-table {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .draft-row {
      display: grid;
      grid-template-columns: 1fr 65px 75px 150px 75px 24px;
      gap: 8px;
      align-items: center;
      padding: 6px 10px;
      background: rgba(30, 41, 59, 0.6);
      border-radius: 6px;
      font-size: 0.8rem;
    }

    .sm-input {
      width: 100%;
      height: 26px;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      color: #fff;
      text-align: right;
      padding: 0 4px;
      font-size: 0.78rem;
    }

    .sm-select {
      width: 100%;
      height: 26px;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      color: #cbd5e1;
      font-size: 0.72rem;
    }

    .btn-remove { background: none; border: none; color: #ef4444; cursor: pointer; font-size: 0.85rem; }
    .empty-draft-prompt { text-align: center; color: #64748b; font-size: 0.8rem; padding: 16px; }

    /* SETTLEMENT */
    .settlement-summary-box {
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      padding: 14px;
    }

    .diff-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }

    .diff-card {
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.06);
      padding: 10px 14px;
      border-radius: 8px;
    }

    .diff-label { display: block; font-size: 0.7rem; color: #94a3b8; margin-bottom: 2px; }
    .diff-num { font-size: 1.25rem; font-weight: 800; }
    .net-value { font-size: 1.05rem; }

    .settle-options {
      display: flex;
      gap: 16px;
      margin-top: 6px;
      flex-wrap: wrap;
    }

    .radio-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      color: #cbd5e1;
      cursor: pointer;
    }

    .modal-footer {
      padding: 14px 22px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    /* VOUCHER PRINT */
    .printable-voucher {
      background: #fff;
      color: #000;
      font-family: 'Courier New', Courier, monospace;
      padding: 16px;
    }

    .voucher-box { font-size: 0.78rem; }
    .store-name { font-size: 1rem; font-weight: 800; margin: 0; }
    .divider-dashed { border-bottom: 1px dashed #000; margin: 8px 0; }
    .divider-solid { border-bottom: 1px solid #000; margin: 6px 0; }
    .meta-row { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 0.72rem; }

    .credit-banner {
      background: #ecfdf5;
      border: 1px dashed #059669;
      color: #065f46;
      padding: 8px;
      border-radius: 6px;
      margin: 8px 0;
      text-align: center;
      font-size: 0.8rem;
    }

    .receipt-table { width: 100%; border-collapse: collapse; font-size: 0.75rem; margin: 6px 0; }
    .receipt-table th { border-bottom: 1px solid #000; padding: 3px; font-size: 0.7rem; text-align: left; }
    .receipt-table td { padding: 4px 3px; }

    .action-tag { padding: 1px 4px; border-radius: 3px; font-size: 0.65rem; font-weight: 700; }
    .action-tag.ret { background: #f3e8ff; color: #7e22ce; }
    .action-tag.exc { background: #e0f2fe; color: #0369a1; }

    .totals-block { font-size: 0.78rem; max-width: 240px; margin-left: auto; }
    .tot-line { display: flex; justify-content: space-between; margin-bottom: 2px; }

    .empty-state { padding: 48px; text-align: center; color: #64748b; }
    .empty-icon { font-size: 3rem; margin-bottom: 8px; display: block; }
    .loading-state { padding: 60px; text-align: center; color: #94a3b8; }
  `]
})
export class ClothSalesReturnsComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);

  returns = signal<ClothSalesReturn[]>([]);
  summary = signal<ClothSalesReturnSummary | null>(null);
  catalogueItems = signal<ClothPosLookupItem[]>([]);
  isLoading = signal(false);

  // Filters
  searchTerm = '';
  selectedType: 'all' | 'Exchange' | 'Return' = 'all';

  // Process Modal State
  showProcessModal = signal(false);
  draftReturnType: 'Exchange' | 'Return' = 'Exchange';
  draftCustomerName = 'Walk-in Customer';
  draftCustomerPhone = '';
  draftOriginalInvoice = '';
  draftReason = 'Size Issue';
  draftRemarks = '';
  draftSettlementMode = 'Even';
  isSubmitting = signal(false);

  // Items Draft
  returnItems = signal<ReturnItemDraft[]>([]);
  exchangeItems = signal<ReplacementItemDraft[]>([]);

  // Computed Totals
  totalReturnAmount = signal(0);
  totalExchangeAmount = signal(0);
  netDifference = signal(0);

  // View Voucher
  selectedReturn = signal<ClothSalesReturn | null>(null);

  ngOnInit(): void {
    this.loadSummary();
    this.loadReturns();
    this.loadCatalogue();
  }

  loadSummary(): void {
    this.clothHubService.getSalesReturnSummary().subscribe({
      next: (res) => {
        if (res.data) this.summary.set(res.data);
      }
    });
  }

  loadCatalogue(): void {
    this.clothHubService.searchPosItems().subscribe({
      next: (res) => {
        if (res.data) this.catalogueItems.set(res.data);
      }
    });
  }

  loadReturns(): void {
    this.isLoading.set(true);
    const returnTypeParam = this.selectedType === 'all' ? undefined : this.selectedType;

    this.clothHubService.getSalesReturns(undefined, undefined, this.searchTerm.trim() || undefined, returnTypeParam).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) this.returns.set(res.data);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  setTypeFilter(type: 'all' | 'Exchange' | 'Return'): void {
    this.selectedType = type;
    this.loadReturns();
  }

  onFilterChange(): void {
    this.loadReturns();
  }

  openProcessModal(): void {
    this.returnItems.set([]);
    this.exchangeItems.set([]);
    this.draftCustomerName = 'Walk-in Customer';
    this.draftCustomerPhone = '';
    this.draftOriginalInvoice = '';
    this.draftReason = 'Size Issue';
    this.draftRemarks = '';
    this.draftSettlementMode = 'Even';
    this.recalcTotals();
    this.showProcessModal.set(true);
  }

  setDraftReturnType(type: 'Exchange' | 'Return'): void {
    this.draftReturnType = type;
    if (type === 'Return') {
      this.exchangeItems.set([]);
      this.draftSettlementMode = 'CreditNote';
    } else {
      this.draftSettlementMode = 'Even';
    }
    this.recalcTotals();
  }

  addReturnVariant(variantId: string): void {
    if (!variantId) return;
    const variant = this.catalogueItems().find(c => c.variantId === variantId);
    if (!variant) return;

    const current = [...this.returnItems()];
    current.push({
      variantId: variant.variantId,
      itemDescription: `${variant.productName} (${variant.sizeName} / ${variant.colourName})`,
      sku: variant.sku,
      sizeName: variant.sizeName,
      colourName: variant.colourName,
      quantity: 1,
      unitPrice: variant.sellingPrice,
      condition: 'Fresh / Resaleable'
    });

    this.returnItems.set(current);
    this.recalcTotals();
  }

  removeReturnItem(index: number): void {
    const current = [...this.returnItems()];
    current.splice(index, 1);
    this.returnItems.set(current);
    this.recalcTotals();
  }

  addExchangeVariant(variantId: string): void {
    if (!variantId) return;
    const variant = this.catalogueItems().find(c => c.variantId === variantId);
    if (!variant) return;

    if (variant.currentStock <= 0) {
      this.notify.warning(`Selected replacement garment "${variant.productName}" is out of showroom stock!`);
      return;
    }

    const current = [...this.exchangeItems()];
    current.push({
      variantId: variant.variantId,
      itemDescription: `${variant.productName} (${variant.sizeName} / ${variant.colourName})`,
      sku: variant.sku,
      sizeName: variant.sizeName,
      colourName: variant.colourName,
      maxStock: variant.currentStock,
      quantity: 1,
      unitPrice: variant.sellingPrice
    });

    this.exchangeItems.set(current);
    this.recalcTotals();
  }

  removeExchangeItem(index: number): void {
    const current = [...this.exchangeItems()];
    current.splice(index, 1);
    this.exchangeItems.set(current);
    this.recalcTotals();
  }

  recalcTotals(): void {
    const retVal = this.returnItems().reduce((acc, it) => acc + (it.quantity * it.unitPrice), 0);
    const excVal = this.draftReturnType === 'Exchange'
      ? this.exchangeItems().reduce((acc, it) => acc + (it.quantity * it.unitPrice), 0)
      : 0;

    const diff = excVal - retVal;

    this.totalReturnAmount.set(retVal);
    this.totalExchangeAmount.set(excVal);
    this.netDifference.set(diff);

    // Auto default settlement
    if (diff === 0) {
      this.draftSettlementMode = 'Even';
    } else if (diff > 0 && this.draftSettlementMode === 'Even') {
      this.draftSettlementMode = 'Cash';
    } else if (diff < 0 && (this.draftSettlementMode === 'Even' || this.draftSettlementMode === 'Cash')) {
      this.draftSettlementMode = 'CreditNote';
    }
  }

  submitReturnOrExchange(): void {
    if (this.returnItems().length === 0) {
      this.notify.warning('Please add at least one returned garment item.');
      return;
    }
    if (this.draftReturnType === 'Exchange' && this.exchangeItems().length === 0) {
      this.notify.warning('Please select replacement garment item(s) for the exchange.');
      return;
    }

    this.isSubmitting.set(true);

    const returnPayload: CreateClothReturnItemInput[] = this.returnItems().map(it => ({
      clothProductVariantId: it.variantId,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      condition: it.condition
    }));

    const exchangePayload: CreateClothReturnItemInput[] = this.draftReturnType === 'Exchange'
      ? this.exchangeItems().map(it => ({
          clothProductVariantId: it.variantId,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          condition: 'Fresh / Resaleable'
        }))
      : [];

    const request: CreateClothSalesReturnRequest = {
      originalInvoiceNumber: this.draftOriginalInvoice.trim() || undefined,
      customerName: this.draftCustomerName || 'Walk-in Customer',
      customerPhone: this.draftCustomerPhone.trim() || undefined,
      returnType: this.draftReturnType,
      reason: this.draftReason,
      remarks: this.draftRemarks.trim() || undefined,
      settlementMode: this.draftSettlementMode,
      returnItems: returnPayload,
      exchangeItems: exchangePayload
    };

    this.clothHubService.createSalesReturnOrExchange(request).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.showProcessModal.set(false);
        if (res.data) {
          this.selectedReturn.set(res.data);
          this.notify.success(`Processed ${res.data.returnType} ${res.data.returnNumber} successfully!`);
          this.loadReturns();
          this.loadSummary();
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.notify.error(err.error?.message || 'Failed to process return/exchange transaction.');
      }
    });
  }

  viewDetails(ret: ClothSalesReturn): void {
    this.selectedReturn.set(ret);
  }

  triggerPrint(): void {
    window.print();
  }
}
