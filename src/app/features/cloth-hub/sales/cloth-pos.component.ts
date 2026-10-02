import { Component, inject, signal, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothPosLookupItem,
  ClothSalesInvoice,
  CreateClothSalesInvoiceRequest,
  CreateClothSalesInvoiceItemRequest,
  ClothCategory
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  brandName: string;
  categoryName: string;
  sku: string;
  barcode: string;
  sizeName: string;
  colourName: string;
  colourHex: string;
  mrp: number;
  sellingPrice: number;
  maxStock: number;
  quantity: number;
  discountAmount: number;
  gstRate: number;
  lineTotal: number;
}

interface HeldBill {
  id: string;
  customerName: string;
  customerPhone?: string;
  heldAt: string;
  totalPieces: number;
  grandTotal: number;
  items: CartItem[];
}

@Component({
  selector: 'app-cloth-pos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="pos-container animate-fade-in">
      <!-- POS Top Bar -->
      <header class="pos-header glass-card">
        <div class="pos-brand">
          <div class="brand-badge">
            <span class="hub-tag">CLOTH HUB</span>
            <span class="pos-tag">POS TERMINAL</span>
          </div>
          <span class="counter-badge">⚡ Counter 01 &bull; Live Barcode Scanner</span>
        </div>

        <!-- Fast Barcode Input (Always Ready) -->
        <div class="barcode-search-box">
          <div class="input-with-icon">
            <span class="scan-icon">📷</span>
            <input
              #barcodeInput
              type="text"
              class="pos-barcode-input"
              [(ngModel)]="barcodeTerm"
              (keydown.enter)="onBarcodeScan()"
              placeholder="Scan Barcode or Type SKU (Press Enter)..."
              autocomplete="off"
            />
            <button class="btn-scan" (click)="onBarcodeScan()" [disabled]="!barcodeTerm.trim()">
              Scan
            </button>
          </div>
        </div>

        <div class="header-actions">
          <button class="btn-header-action" (click)="toggleHeldBillsModal()" [class.has-held]="heldBills().length > 0">
            <span>📦 Held Bills</span>
            <span class="badge" *ngIf="heldBills().length > 0">{{ heldBills().length }}</span>
          </button>
          <a routerLink="/cloth-hub/sales/invoices" class="btn-header-action">
            <span>📋 Invoices History</span>
          </a>
          <button class="btn-header-action text-danger" (click)="clearCart()" [disabled]="cart().length === 0">
            <span>🗑️ Clear</span>
          </button>
        </div>
      </header>

      <!-- Main POS Working Area -->
      <div class="pos-main-grid">
        <!-- LEFT: Apparel Catalogue & Visual Picker -->
        <section class="catalogue-section glass-card">
          <!-- Search & Filter Controls -->
          <div class="catalogue-toolbar">
            <div class="search-input-wrapper">
              <span class="search-icon">🔍</span>
              <input
                type="text"
                class="search-box"
                placeholder="Search style, garment name, brand, SKU..."
                [(ngModel)]="searchQuery"
                (input)="filterCatalogue()"
              />
              <button *ngIf="searchQuery" class="clear-search-btn" (click)="searchQuery = ''; filterCatalogue()">✕</button>
            </div>

            <!-- Categories Scroller -->
            <div class="category-tabs">
              <button
                class="cat-chip"
                [class.active]="selectedCategoryId === null"
                (click)="selectCategory(null)"
              >
                All Apparel
              </button>
              <button
                *ngFor="let cat of categories()"
                class="cat-chip"
                [class.active]="selectedCategoryId === cat.id"
                (click)="selectCategory(cat.id)"
              >
                {{ cat.name }}
              </button>
            </div>
          </div>

          <!-- Product Variant Cards Grid -->
          <div class="variants-grid" *ngIf="!isLoadingItems(); else loadingItemsTpl">
            <div
              *ngFor="let item of filteredItems()"
              class="variant-card"
              [class.out-of-stock]="item.currentStock <= 0"
              (click)="addItemToCart(item)"
            >
              <div class="card-badges">
                <span class="brand-chip">{{ item.brandName || 'Brand' }}</span>
                <span class="stock-chip" [class.low]="item.currentStock > 0 && item.currentStock <= 3" [class.empty]="item.currentStock <= 0">
                  {{ item.currentStock > 0 ? item.currentStock + ' in stock' : 'Out of stock' }}
                </span>
              </div>

              <div class="card-content">
                <h4 class="product-title" [title]="item.productName">{{ item.productName }}</h4>
                <div class="sku-meta">{{ item.sku }}</div>

                <div class="variant-chips-row">
                  <span class="size-pill">{{ item.sizeName }}</span>
                  <span class="colour-pill" [style.border-color]="item.colourHex || '#94a3b8'">
                    <span class="colour-dot" [style.background-color]="item.colourHex || '#94a3b8'"></span>
                    {{ item.colourName }}
                  </span>
                </div>
              </div>

              <div class="card-footer">
                <div class="price-stack">
                  <span class="mrp" *ngIf="item.mrp > item.sellingPrice">₹{{ item.mrp | number:'1.2-2' }}</span>
                  <span class="selling-price">₹{{ item.sellingPrice | number:'1.2-2' }}</span>
                </div>
                <button
                  class="btn-add-cart"
                  [disabled]="item.currentStock <= 0"
                  (click)="$event.stopPropagation(); addItemToCart(item)"
                >
                  <span *ngIf="item.currentStock > 0">+ Add</span>
                  <span *ngIf="item.currentStock <= 0">0 Stk</span>
                </button>
              </div>
            </div>

            <div class="empty-state" *ngIf="filteredItems().length === 0">
              <span class="empty-icon">👕</span>
              <p class="empty-text">No garments matching "{{ searchQuery }}"</p>
              <button class="btn btn-secondary btn-sm" (click)="searchQuery = ''; selectedCategoryId = null; filterCatalogue()">
                Reset Filters
              </button>
            </div>
          </div>

          <ng-template #loadingItemsTpl>
            <div class="pos-loading-state">
              <div class="spinner"></div>
              <span>Loading garment catalogue...</span>
            </div>
          </ng-template>
        </section>

        <!-- RIGHT: Live POS Cart & Billing Panel -->
        <section class="cart-section glass-card">
          <!-- Cart Header / Customer Details -->
          <div class="cart-header">
            <div class="customer-strip">
              <div class="cust-field">
                <label>Customer Mobile</label>
                <input
                  type="tel"
                  maxlength="10"
                  placeholder="10-digit mobile"
                  [(ngModel)]="customerPhone"
                  class="cust-input"
                />
              </div>
              <div class="cust-field">
                <label>Customer Name</label>
                <input
                  type="text"
                  placeholder="Walk-in Customer"
                  [(ngModel)]="customerName"
                  class="cust-input"
                />
              </div>
            </div>
          </div>

          <!-- Cart Items Table / List -->
          <div class="cart-items-container">
            <div class="cart-table-head">
              <span class="col-item">Garment / Variant</span>
              <span class="col-qty">Qty</span>
              <span class="col-rate">Rate</span>
              <span class="col-disc">Disc</span>
              <span class="col-total">Total</span>
              <span class="col-action"></span>
            </div>

            <div class="cart-items-list" *ngIf="cart().length > 0; else emptyCartTpl">
              <div class="cart-row" *ngFor="let item of cart(); let i = index">
                <div class="col-item">
                  <div class="item-title">{{ item.productName }}</div>
                  <div class="item-meta">
                    <span class="size-pill-sm">{{ item.sizeName }}</span>
                    <span class="colour-pill-sm">
                      <span class="dot-sm" [style.background-color]="item.colourHex || '#94a3b8'"></span>
                      {{ item.colourName }}
                    </span>
                    <span class="sku-sm">{{ item.sku }}</span>
                  </div>
                </div>

                <div class="col-qty">
                  <div class="qty-control">
                    <button class="qty-btn" (click)="decrementQty(i)">-</button>
                    <span class="qty-val">{{ item.quantity }}</span>
                    <button class="qty-btn" (click)="incrementQty(i)">+</button>
                  </div>
                </div>

                <div class="col-rate">
                  <span class="rate-val">₹{{ item.sellingPrice | number:'1.2-2' }}</span>
                </div>

                <div class="col-disc">
                  <input
                    type="number"
                    min="0"
                    [(ngModel)]="item.discountAmount"
                    (input)="recalcTotals()"
                    class="row-disc-input"
                    title="Per item discount in ₹"
                  />
                </div>

                <div class="col-total">
                  <span class="line-total-val">₹{{ item.lineTotal | number:'1.2-2' }}</span>
                </div>

                <div class="col-action">
                  <button class="btn-remove-row" (click)="removeFromCart(i)" title="Remove item">✕</button>
                </div>
              </div>
            </div>

            <ng-template #emptyCartTpl>
              <div class="empty-cart-state">
                <div class="cart-empty-icon">🛒</div>
                <h3>Cart is Empty</h3>
                <p>Scan a barcode or click any garment card to start billing.</p>
              </div>
            </ng-template>
          </div>

          <!-- Cart Bottom Summary & Checkout -->
          <div class="cart-summary-section">
            <div class="summary-breakdown">
              <div class="summary-line">
                <span>Total Pieces:</span>
                <span class="font-bold">{{ totalPieces() }} Pcs</span>
              </div>
              <div class="summary-line">
                <span>Subtotal (Excl. Tax):</span>
                <span>₹{{ subTotal() | number:'1.2-2' }}</span>
              </div>
              <div class="summary-line">
                <span>GST Tax (Included):</span>
                <span>₹{{ taxAmount() | number:'1.2-2' }}</span>
              </div>
              <div class="summary-line bill-discount-line">
                <span>Bill Discount:</span>
                <div class="disc-input-wrap">
                  <span>₹</span>
                  <input
                    type="number"
                    min="0"
                    [(ngModel)]="overallDiscount"
                    (input)="recalcTotals()"
                    class="bill-disc-input"
                  />
                </div>
              </div>
              <div class="summary-line" *ngIf="roundOff() !== 0">
                <span>Round Off:</span>
                <span>₹{{ roundOff() | number:'1.2-2' }}</span>
              </div>
              <div class="summary-line grand-total-line">
                <span>GRAND TOTAL:</span>
                <span class="grand-total-val">₹{{ grandTotal() | number:'1.2-2' }}</span>
              </div>
            </div>

            <div class="checkout-actions">
              <button
                class="btn-hold"
                [disabled]="cart().length === 0"
                (click)="holdCurrentBill()"
                title="Hold bill to attend next customer"
              >
                ⏸️ Hold Bill
              </button>
              <button
                class="btn-checkout"
                [disabled]="cart().length === 0"
                (click)="openCheckoutModal()"
              >
                <span>⚡ Pay & Print Bill (₹{{ grandTotal() | number:'1.2-2' }})</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- CHECKOUT & PAYMENT MODAL -->
      <div class="modal-backdrop" *ngIf="showCheckoutModal()">
        <div class="modal-card checkout-modal animate-scale-up">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">Complete POS Payment</h3>
              <p class="modal-subtitle">Select payment method, record cash tender, and generate invoice.</p>
            </div>
            <button class="modal-close" (click)="showCheckoutModal.set(false)">✕</button>
          </div>

          <div class="modal-body">
            <!-- Amount Banner -->
            <div class="checkout-amount-banner">
              <span class="label">Amount Payable:</span>
              <span class="amount">₹{{ grandTotal() | number:'1.2-2' }}</span>
              <span class="pieces-tag">{{ totalPieces() }} Garment Pieces</span>
            </div>

            <!-- Payment Mode Selector -->
            <div class="form-group mt-3">
              <label class="form-label">Payment Mode</label>
              <div class="payment-modes-grid">
                <button
                  type="button"
                  class="mode-btn"
                  [class.active]="paymentMode === 'Cash'"
                  (click)="setPaymentMode('Cash')"
                >
                  <span class="mode-icon">💵</span>
                  <span class="mode-name">Cash</span>
                </button>
                <button
                  type="button"
                  class="mode-btn"
                  [class.active]="paymentMode === 'UPI'"
                  (click)="setPaymentMode('UPI')"
                >
                  <span class="mode-icon">📱</span>
                  <span class="mode-name">UPI / QR</span>
                </button>
                <button
                  type="button"
                  class="mode-btn"
                  [class.active]="paymentMode === 'Card'"
                  (click)="setPaymentMode('Card')"
                >
                  <span class="mode-icon">💳</span>
                  <span class="mode-name">Card / POS</span>
                </button>
                <button
                  type="button"
                  class="mode-btn"
                  [class.active]="paymentMode === 'Credit'"
                  (click)="setPaymentMode('Credit')"
                >
                  <span class="mode-icon">📝</span>
                  <span class="mode-name">Store Credit</span>
                </button>
              </div>
            </div>

            <!-- Cash Tender Calculation (If Cash Selected) -->
            <div class="cash-calc-panel" *ngIf="paymentMode === 'Cash'">
              <div class="form-group">
                <label class="form-label">Amount Tendered / Received (₹)</label>
                <input
                  type="number"
                  class="form-input tender-input"
                  [(ngModel)]="amountReceived"
                  (input)="recalcChange()"
                />
              </div>

              <!-- Quick Tender Preset Chips -->
              <div class="preset-chips">
                <button type="button" class="preset-chip" (click)="setTenderExact()">Exact (₹{{ grandTotal() }})</button>
                <button type="button" class="preset-chip" (click)="setTenderAmount(roundUpToNext(grandTotal(), 100))">
                  ₹{{ roundUpToNext(grandTotal(), 100) }}
                </button>
                <button type="button" class="preset-chip" (click)="setTenderAmount(roundUpToNext(grandTotal(), 500))">
                  ₹{{ roundUpToNext(grandTotal(), 500) }}
                </button>
                <button type="button" class="preset-chip" (click)="setTenderAmount(2000)">₹2,000</button>
              </div>

              <div class="change-banner" [class.short]="amountReceived < grandTotal()">
                <div class="change-col">
                  <span class="change-label">Change to Return:</span>
                  <span class="change-val">₹{{ changeToReturn | number:'1.2-2' }}</span>
                </div>
                <div class="change-status" *ngIf="amountReceived < grandTotal()">
                  ⚠️ Short by ₹{{ (grandTotal() - amountReceived) | number:'1.2-2' }}
                </div>
              </div>
            </div>

            <!-- Notes & Remarks -->
            <div class="form-group mt-3">
              <label class="form-label">Customer GSTIN / Invoice Remarks (Optional)</label>
              <input
                type="text"
                class="form-input"
                [(ngModel)]="checkoutNotes"
                placeholder="e.g. 29AAAAA0000A1Z5 or Counter gift voucher"
              />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCheckoutModal.set(false)">Cancel</button>
            <button
              class="btn btn-primary btn-lg"
              [disabled]="isSubmitting() || (paymentMode === 'Cash' && amountReceived < grandTotal())"
              (click)="submitAndPrintBill()"
            >
              <span *ngIf="!isSubmitting()">🖨️ Confirm & Print Bill</span>
              <span *ngIf="isSubmitting()">Generating Invoice...</span>
            </button>
          </div>
        </div>
      </div>

      <!-- HELD BILLS MODAL -->
      <div class="modal-backdrop" *ngIf="showHeldBillsModal()">
        <div class="modal-card animate-scale-up">
          <div class="modal-header">
            <h3 class="modal-title">Parked / Held Customer Bills</h3>
            <button class="modal-close" (click)="showHeldBillsModal.set(false)">✕</button>
          </div>
          <div class="modal-body">
            <div class="held-bills-list" *ngIf="heldBills().length > 0; else noHeldBillsTpl">
              <div class="held-bill-item" *ngFor="let hb of heldBills(); let i = index">
                <div class="hb-info">
                  <strong>{{ hb.customerName }}</strong>
                  <span *ngIf="hb.customerPhone">({{ hb.customerPhone }})</span>
                  <div class="text-muted text-xs">Parked at: {{ hb.heldAt }} &bull; {{ hb.totalPieces }} Garments</div>
                </div>
                <div class="hb-amount font-bold">₹{{ hb.grandTotal | number:'1.2-2' }}</div>
                <div class="hb-actions">
                  <button class="btn btn-primary btn-sm" (click)="restoreHeldBill(i)">Restore Cart</button>
                  <button class="btn btn-secondary btn-sm text-danger" (click)="discardHeldBill(i)">✕</button>
                </div>
              </div>
            </div>
            <ng-template #noHeldBillsTpl>
              <p class="text-center text-muted py-4">No parked bills right now.</p>
            </ng-template>
          </div>
        </div>
      </div>

      <!-- PRINT RECEIPT / TAX INVOICE MODAL -->
      <div class="modal-backdrop print-modal-backdrop" *ngIf="showReceiptModal()">
        <div class="modal-card receipt-modal animate-scale-up">
          <div class="modal-header no-print">
            <div class="print-toggles">
              <button
                class="btn-toggle"
                [class.active]="receiptFormat === 'thermal'"
                (click)="receiptFormat = 'thermal'"
              >
                🖨️ 80mm Thermal Receipt
              </button>
              <button
                class="btn-toggle"
                [class.active]="receiptFormat === 'a4'"
                (click)="receiptFormat = 'a4'"
              >
                📄 Standard Tax Invoice (A4)
              </button>
            </div>
            <div class="header-btns">
              <button class="btn btn-primary" (click)="triggerPrint()">🖨️ Print Now</button>
              <button class="modal-close" (click)="closeReceiptModal()">✕</button>
            </div>
          </div>

          <!-- Printable Bill Area -->
          <div class="printable-invoice-content" [class.thermal-view]="receiptFormat === 'thermal'" [class.a4-view]="receiptFormat === 'a4'" #printSection>
            <!-- Receipt Header -->
            <div class="receipt-header">
              <h2 class="store-name">CLOTH HUB FASHION</h2>
              <p class="store-meta">Readymade Garments & Ethnic Retail Store</p>
              <p class="store-meta">GSTIN: 27AABCB1234F1Z8 &bull; Ph: +91 98765 43210</p>
              <p class="store-meta">MG Road Fashion Street, Mumbai - 400001</p>
              <div class="divider-dashed"></div>
              <div class="bill-title-bar">
                <span>TAX INVOICE</span>
                <span>ORIGINAL FOR RECIPIENT</span>
              </div>
              <div class="invoice-meta-grid">
                <div><strong>Inv No:</strong> {{ currentInvoice()?.invoiceNumber }}</div>
                <div><strong>Date:</strong> {{ currentInvoice()?.invoiceDate | date:'dd-MMM-yyyy HH:mm' }}</div>
                <div><strong>Cust:</strong> {{ currentInvoice()?.customerName }}</div>
                <div><strong>Phone:</strong> {{ currentInvoice()?.customerPhone || 'N/A' }}</div>
                <div><strong>Pay Mode:</strong> {{ currentInvoice()?.paymentMode }}</div>
                <div><strong>Cashier:</strong> {{ currentInvoice()?.cashierName || 'Counter 01' }}</div>
              </div>
              <div class="divider-dashed"></div>
            </div>

            <!-- Items Table -->
            <table class="receipt-table">
              <thead>
                <tr>
                  <th class="text-left">Item / Style</th>
                  <th class="text-center">Sz</th>
                  <th class="text-center">Col</th>
                  <th class="text-right">Qty</th>
                  <th class="text-right">Rate</th>
                  <th class="text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of currentInvoice()?.items">
                  <td class="text-left">
                    <div class="item-desc">{{ item.itemDescription }}</div>
                    <div class="sku-code text-xs text-muted">{{ item.sku }}</div>
                  </td>
                  <td class="text-center">{{ item.sizeName }}</td>
                  <td class="text-center">{{ item.colourName }}</td>
                  <td class="text-right font-bold">{{ item.quantity }}</td>
                  <td class="text-right">{{ item.unitSellingPrice | number:'1.2-2' }}</td>
                  <td class="text-right font-bold">{{ item.lineTotal | number:'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>

            <div class="divider-dashed"></div>

            <!-- Receipt Totals -->
            <div class="receipt-totals-box">
              <div class="totals-line">
                <span>Total Items / Pieces:</span>
                <span>{{ currentInvoice()?.totalPieces }} Pcs</span>
              </div>
              <div class="totals-line">
                <span>Subtotal:</span>
                <span>₹{{ currentInvoice()?.subTotal | number:'1.2-2' }}</span>
              </div>
              <div class="totals-line" *ngIf="(currentInvoice()?.discountAmount || 0) > 0">
                <span>Discount Allowed:</span>
                <span>-₹{{ currentInvoice()?.discountAmount | number:'1.2-2' }}</span>
              </div>
              <div class="totals-line">
                <span>GST Tax (Included):</span>
                <span>₹{{ currentInvoice()?.taxAmount | number:'1.2-2' }}</span>
              </div>
              <div class="totals-line" *ngIf="(currentInvoice()?.roundOff || 0) !== 0">
                <span>Round Off:</span>
                <span>₹{{ currentInvoice()?.roundOff | number:'1.2-2' }}</span>
              </div>
              <div class="divider-solid"></div>
              <div class="totals-line grand-line">
                <strong>NET PAYABLE:</strong>
                <strong>₹{{ currentInvoice()?.grandTotal | number:'1.2-2' }}</strong>
              </div>
              <div class="divider-solid"></div>
              <div class="totals-line">
                <span>Amount Paid:</span>
                <span>₹{{ currentInvoice()?.paidAmount | number:'1.2-2' }}</span>
              </div>
              <div class="totals-line" *ngIf="(currentInvoice()?.changeReturned || 0) > 0">
                <span>Change Returned:</span>
                <span>₹{{ currentInvoice()?.changeReturned | number:'1.2-2' }}</span>
              </div>
            </div>

            <!-- Exchange Policy & Barcode Footer -->
            <div class="receipt-footer">
              <div class="barcode-display">
                <span class="barcode-font">*{{ currentInvoice()?.invoiceNumber }}*</span>
                <span class="barcode-text">{{ currentInvoice()?.invoiceNumber }}</span>
              </div>
              <p class="policy-note"><strong>EXCHANGE POLICY:</strong> Items can be exchanged within 7 days with original invoice and intact tags. No refund in cash.</p>
              <p class="thank-you">THANK YOU FOR SHOPPING WITH US! VISIT AGAIN.</p>
            </div>
          </div>

          <div class="modal-footer no-print">
            <button class="btn btn-secondary" (click)="closeReceiptModal()">Close & New Bill</button>
            <button class="btn btn-primary" (click)="triggerPrint()">🖨️ Print Receipt</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: calc(100vh - 72px);
      overflow: hidden;
    }

    .pos-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 12px 16px;
      gap: 12px;
      background: radial-gradient(circle at 10% 20%, rgba(20, 24, 38, 0.95) 0%, rgba(12, 14, 24, 0.98) 100%);
      color: #f1f5f9;
      box-sizing: border-box;
    }

    /* TOP HEADER */
    .pos-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 10px 18px;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(12px);
    }

    .pos-brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-badge {
      display: flex;
      align-items: center;
      gap: 6px;
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      padding: 4px 10px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.8rem;
    }

    .hub-tag { letter-spacing: 0.05em; }
    .pos-tag { opacity: 0.85; font-size: 0.7rem; border-left: 1px solid rgba(255,255,255,0.3); padding-left: 6px; }

    .counter-badge {
      font-size: 0.8rem;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.1);
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid rgba(56, 189, 248, 0.2);
    }

    /* BARCODE INPUT */
    .barcode-search-box {
      flex: 1;
      max-width: 580px;
    }

    .input-with-icon {
      position: relative;
      display: flex;
      align-items: center;
    }

    .scan-icon {
      position: absolute;
      left: 12px;
      font-size: 1.1rem;
      pointer-events: none;
    }

    .pos-barcode-input {
      width: 100%;
      height: 44px;
      padding: 0 90px 0 42px;
      background: #0f172a;
      border: 2px solid #6366f1;
      border-radius: 10px;
      color: #38bdf8;
      font-size: 1rem;
      font-weight: 600;
      letter-spacing: 0.03em;
      outline: none;
      box-shadow: 0 0 16px rgba(99, 102, 241, 0.25);
      transition: all 0.2s ease;
    }

    .pos-barcode-input:focus {
      border-color: #a855f7;
      box-shadow: 0 0 20px rgba(168, 85, 247, 0.4);
    }

    .btn-scan {
      position: absolute;
      right: 6px;
      background: #4f46e5;
      color: #fff;
      border: none;
      padding: 6px 14px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
      transition: background 0.15s;
    }

    .btn-scan:hover:not(:disabled) {
      background: #4338ca;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .btn-header-action {
      display: flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.15s ease;
    }

    .btn-header-action:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
    }

    .btn-header-action.has-held {
      background: rgba(245, 158, 11, 0.15);
      border-color: #f59e0b;
      color: #f59e0b;
    }

    .badge {
      background: #ef4444;
      color: #fff;
      font-size: 0.7rem;
      padding: 1px 6px;
      border-radius: 10px;
      font-weight: 700;
    }

    .text-danger { color: #f87171 !important; }

    /* POS MAIN GRID */
    .pos-main-grid {
      display: grid;
      grid-template-columns: 1fr 480px;
      gap: 14px;
      flex: 1;
      min-height: 0;
    }

    @media (max-width: 1200px) {
      .pos-main-grid {
        grid-template-columns: 1fr 420px;
      }
    }

    /* CATALOGUE SECTION */
    .catalogue-section {
      display: flex;
      flex-direction: column;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.06);
      overflow: hidden;
      min-height: 0;
    }

    .catalogue-toolbar {
      padding: 12px 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .search-input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .search-icon {
      position: absolute;
      left: 10px;
      font-size: 0.9rem;
      opacity: 0.6;
    }

    .search-box {
      width: 100%;
      height: 38px;
      padding: 0 32px 0 34px;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: #fff;
      font-size: 0.85rem;
      outline: none;
    }

    .search-box:focus {
      border-color: #6366f1;
    }

    .clear-search-btn {
      position: absolute;
      right: 10px;
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
    }

    .category-tabs {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 4px;
    }

    .cat-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8;
      padding: 5px 12px;
      border-radius: 20px;
      font-size: 0.78rem;
      font-weight: 500;
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .cat-chip:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #f1f5f9;
    }

    .cat-chip.active {
      background: #4f46e5;
      border-color: #6366f1;
      color: #fff;
      font-weight: 600;
    }

    /* VARIANTS GRID */
    .variants-grid {
      flex: 1;
      overflow-y: auto;
      padding: 14px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 12px;
      align-content: start;
    }

    .variant-card {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 10px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
      position: relative;
    }

    .variant-card:hover {
      transform: translateY(-2px);
      border-color: #6366f1;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
    }

    .variant-card.out-of-stock {
      opacity: 0.55;
      filter: grayscale(0.4);
      cursor: not-allowed;
    }

    .card-badges {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 4px;
    }

    .brand-chip {
      background: rgba(99, 102, 241, 0.15);
      color: #818cf8;
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .stock-chip {
      font-size: 0.68rem;
      color: #10b981;
      background: rgba(16, 185, 129, 0.1);
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
    }

    .stock-chip.low {
      color: #f59e0b;
      background: rgba(245, 158, 11, 0.1);
    }

    .stock-chip.empty {
      color: #ef4444;
      background: rgba(239, 68, 68, 0.1);
    }

    .product-title {
      font-size: 0.88rem;
      font-weight: 600;
      color: #f8fafc;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sku-meta {
      font-size: 0.7rem;
      color: #64748b;
      font-family: monospace;
    }

    .variant-chips-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
    }

    .size-pill {
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #38bdf8;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .colour-pill {
      display: flex;
      align-items: center;
      gap: 4px;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #e2e8f0;
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .colour-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .card-footer {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      margin-top: 4px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      padding-top: 6px;
    }

    .price-stack {
      display: flex;
      flex-direction: column;
    }

    .mrp {
      font-size: 0.72rem;
      color: #64748b;
      text-decoration: line-through;
    }

    .selling-price {
      font-size: 1rem;
      font-weight: 700;
      color: #34d399;
    }

    .btn-add-cart {
      background: #4f46e5;
      color: #fff;
      border: none;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
    }

    .btn-add-cart:hover:not(:disabled) {
      background: #4338ca;
    }

    .btn-add-cart:disabled {
      background: #334155;
      color: #64748b;
      cursor: not-allowed;
    }

    .empty-state {
      grid-column: 1 / -1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px;
      color: #64748b;
    }

    .empty-icon { font-size: 2.5rem; margin-bottom: 8px; }

    /* CART & BILLING PANEL */
    .cart-section {
      display: flex;
      flex-direction: column;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      overflow: hidden;
      min-height: 0;
    }

    .cart-header {
      padding: 10px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(15, 23, 42, 0.4);
    }

    .customer-strip {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: 10px;
    }

    .cust-field label {
      display: block;
      font-size: 0.7rem;
      color: #94a3b8;
      margin-bottom: 2px;
    }

    .cust-input {
      width: 100%;
      height: 30px;
      padding: 0 8px;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      color: #fff;
      font-size: 0.8rem;
    }

    .cust-input:focus {
      border-color: #6366f1;
      outline: none;
    }

    /* CART ITEMS LIST */
    .cart-items-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      min-height: 0;
    }

    .cart-table-head {
      display: grid;
      grid-template-columns: 1fr 85px 65px 55px 70px 24px;
      gap: 6px;
      padding: 6px 14px;
      font-size: 0.7rem;
      font-weight: 600;
      color: #94a3b8;
      background: rgba(15, 23, 42, 0.6);
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }

    .cart-items-list {
      flex: 1;
      overflow-y: auto;
      padding: 6px 14px;
    }

    .cart-row {
      display: grid;
      grid-template-columns: 1fr 85px 65px 55px 70px 24px;
      gap: 6px;
      align-items: center;
      padding: 8px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      font-size: 0.8rem;
    }

    .item-title {
      font-weight: 600;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-meta {
      display: flex;
      gap: 4px;
      margin-top: 2px;
    }

    .size-pill-sm {
      background: #1e293b;
      color: #38bdf8;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 0.65rem;
      font-weight: 700;
    }

    .colour-pill-sm {
      display: flex;
      align-items: center;
      gap: 3px;
      background: #1e293b;
      color: #cbd5e1;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 0.65rem;
    }

    .dot-sm { width: 6px; height: 6px; border-radius: 50%; }
    .sku-sm { font-family: monospace; font-size: 0.65rem; color: #64748b; }

    .qty-control {
      display: flex;
      align-items: center;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      overflow: hidden;
      width: fit-content;
    }

    .qty-btn {
      background: none;
      border: none;
      color: #38bdf8;
      width: 24px;
      height: 24px;
      font-weight: 700;
      cursor: pointer;
    }

    .qty-btn:hover { background: rgba(255, 255, 255, 0.1); }
    .qty-val { font-weight: 700; padding: 0 4px; min-width: 18px; text-align: center; }

    .rate-val { color: #cbd5e1; }

    .row-disc-input {
      width: 100%;
      height: 24px;
      padding: 0 4px;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      color: #f59e0b;
      font-size: 0.75rem;
      text-align: right;
    }

    .line-total-val {
      font-weight: 700;
      color: #34d399;
    }

    .btn-remove-row {
      background: none;
      border: none;
      color: #64748b;
      cursor: pointer;
      font-size: 0.8rem;
    }

    .btn-remove-row:hover { color: #ef4444; }

    .empty-cart-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      color: #64748b;
      text-align: center;
    }

    .cart-empty-icon { font-size: 3rem; margin-bottom: 8px; opacity: 0.4; }

    /* CART BOTTOM SUMMARY */
    .cart-summary-section {
      background: rgba(15, 23, 42, 0.85);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      padding: 12px 16px;
    }

    .summary-breakdown {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.82rem;
    }

    .summary-line {
      display: flex;
      justify-content: space-between;
      color: #94a3b8;
    }

    .disc-input-wrap {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .bill-disc-input {
      width: 70px;
      height: 22px;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 4px;
      color: #f59e0b;
      padding: 0 4px;
      text-align: right;
      font-size: 0.8rem;
    }

    .grand-total-line {
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.15);
      color: #fff;
      font-size: 1.15rem;
      font-weight: 700;
    }

    .grand-total-val {
      color: #10b981;
      font-size: 1.35rem;
    }

    .checkout-actions {
      display: grid;
      grid-template-columns: 100px 1fr;
      gap: 10px;
      margin-top: 12px;
    }

    .btn-hold {
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid #f59e0b;
      color: #f59e0b;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.82rem;
      cursor: pointer;
      transition: all 0.15s;
    }

    .btn-hold:hover:not(:disabled) {
      background: #f59e0b;
      color: #000;
    }

    .btn-checkout {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: #fff;
      border: none;
      padding: 12px 16px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 1rem;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
      transition: transform 0.15s, box-shadow 0.15s;
    }

    .btn-checkout:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(16, 185, 129, 0.45);
    }

    .btn-checkout:disabled {
      background: #334155;
      color: #64748b;
      box-shadow: none;
      cursor: not-allowed;
    }

    /* MODALS */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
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
      border-radius: 12px;
      width: 100%;
      max-width: 500px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .checkout-modal { max-width: 560px; }
    .receipt-modal { max-width: 650px; max-height: 90vh; }

    .modal-header {
      padding: 14px 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .modal-title { margin: 0; font-size: 1.15rem; color: #fff; }
    .modal-subtitle { margin: 2px 0 0; font-size: 0.75rem; color: #94a3b8; }
    .modal-close { background: none; border: none; color: #94a3b8; font-size: 1.1rem; cursor: pointer; }

    .modal-body {
      padding: 18px;
      overflow-y: auto;
    }

    .checkout-amount-banner {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid #10b981;
      padding: 14px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .checkout-amount-banner .amount {
      font-size: 1.8rem;
      font-weight: 800;
      color: #34d399;
    }

    .pieces-tag {
      background: #10b981;
      color: #064e3b;
      font-weight: 700;
      font-size: 0.75rem;
      padding: 3px 8px;
      border-radius: 6px;
    }

    .payment-modes-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-top: 6px;
    }

    .mode-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 10px 4px;
      color: #94a3b8;
      cursor: pointer;
      transition: all 0.15s;
    }

    .mode-btn:hover { background: rgba(255, 255, 255, 0.05); color: #fff; }

    .mode-btn.active {
      background: rgba(99, 102, 241, 0.2);
      border-color: #6366f1;
      color: #818cf8;
      font-weight: 600;
    }

    .mode-icon { font-size: 1.4rem; }
    .mode-name { font-size: 0.75rem; }

    .cash-calc-panel {
      margin-top: 14px;
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 12px;
    }

    .tender-input {
      font-size: 1.25rem;
      font-weight: 700;
      color: #38bdf8;
    }

    .preset-chips {
      display: flex;
      gap: 6px;
      margin-top: 8px;
      flex-wrap: wrap;
    }

    .preset-chip {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 0.75rem;
      cursor: pointer;
    }

    .preset-chip:hover {
      background: #4f46e5;
      color: #fff;
    }

    .change-banner {
      margin-top: 10px;
      padding: 10px;
      border-radius: 6px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .change-banner.short {
      background: rgba(239, 68, 68, 0.15);
      border-color: rgba(239, 68, 68, 0.3);
    }

    .change-val {
      font-size: 1.2rem;
      font-weight: 700;
      color: #34d399;
      margin-left: 8px;
    }

    .change-status {
      font-size: 0.75rem;
      color: #ef4444;
      font-weight: 600;
    }

    .modal-footer {
      padding: 12px 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    /* PRINTABLE SECTION / THERMAL BILL */
    .printable-invoice-content {
      background: #fff;
      color: #000;
      padding: 16px;
      font-family: 'Courier New', Courier, monospace;
      max-height: 60vh;
      overflow-y: auto;
    }

    .thermal-view {
      max-width: 380px;
      margin: 0 auto;
      border: 1px dashed #cbd5e1;
      font-size: 0.8rem;
    }

    .a4-view {
      max-width: 100%;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 0.85rem;
    }

    .receipt-header {
      text-align: center;
    }

    .store-name {
      font-size: 1.15rem;
      font-weight: 800;
      margin: 0;
    }

    .store-meta {
      font-size: 0.7rem;
      margin: 2px 0;
      color: #475569;
    }

    .divider-dashed {
      border-bottom: 1px dashed #000;
      margin: 8px 0;
    }

    .divider-solid {
      border-bottom: 1px solid #000;
      margin: 6px 0;
    }

    .bill-title-bar {
      display: flex;
      justify-content: space-between;
      font-size: 0.7rem;
      font-weight: 700;
      margin-bottom: 4px;
    }

    .invoice-meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2px 8px;
      font-size: 0.72rem;
      text-align: left;
    }

    .receipt-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.75rem;
      margin: 6px 0;
    }

    .receipt-table th {
      border-bottom: 1px solid #000;
      padding: 3px 2px;
      font-size: 0.7rem;
    }

    .receipt-table td {
      padding: 4px 2px;
      vertical-align: top;
    }

    .receipt-totals-box {
      font-size: 0.75rem;
    }

    .totals-line {
      display: flex;
      justify-content: space-between;
      margin-bottom: 2px;
    }

    .grand-line {
      font-size: 0.95rem;
      font-weight: 800;
    }

    .receipt-footer {
      text-align: center;
      margin-top: 10px;
    }

    .barcode-display {
      margin: 8px 0 4px;
    }

    .barcode-font {
      font-family: 'Libre Barcode 39', monospace;
      font-size: 1.6rem;
      display: block;
      letter-spacing: 2px;
    }

    .barcode-text {
      font-size: 0.65rem;
      font-family: monospace;
      display: block;
    }

    .policy-note {
      font-size: 0.65rem;
      color: #334155;
      margin: 4px 0;
      line-height: 1.2;
    }

    .thank-you {
      font-size: 0.75rem;
      font-weight: 700;
      margin: 6px 0 0;
    }

    .print-toggles {
      display: flex;
      gap: 6px;
    }

    .btn-toggle {
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.75rem;
      cursor: pointer;
    }

    .btn-toggle.active {
      background: #4f46e5;
      border-color: #6366f1;
      color: #fff;
    }

    /* PRINT MEDIA QUERY */
    @media print {
      body * {
        visibility: hidden !important;
      }
      .printable-invoice-content, .printable-invoice-content * {
        visibility: visible !important;
      }
      .printable-invoice-content {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .no-print {
        display: none !important;
      }
    }
  `]
})
export class ClothPosComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);

  @ViewChild('barcodeInput') barcodeInputRef!: ElementRef<HTMLInputElement>;
  @ViewChild('printSection') printSectionRef!: ElementRef<HTMLDivElement>;

  // Barcode / Scanner
  barcodeTerm = '';

  // Catalogue
  catalogueItems = signal<ClothPosLookupItem[]>([]);
  filteredItems = signal<ClothPosLookupItem[]>([]);
  categories = signal<ClothCategory[]>([]);
  selectedCategoryId: string | null = null;
  searchQuery = '';
  isLoadingItems = signal(false);

  // Cart State
  cart = signal<CartItem[]>([]);
  customerName = 'Walk-in Customer';
  customerPhone = '';
  overallDiscount = 0;

  // Computed Totals
  totalPieces = signal(0);
  subTotal = signal(0);
  taxAmount = signal(0);
  roundOff = signal(0);
  grandTotal = signal(0);

  // Parked / Held Bills
  heldBills = signal<HeldBill[]>([]);
  showHeldBillsModal = signal(false);

  // Checkout State
  showCheckoutModal = signal(false);
  paymentMode = 'Cash';
  amountReceived = 0;
  changeToReturn = 0;
  checkoutNotes = '';
  isSubmitting = signal(false);

  // Receipt Modal State
  showReceiptModal = signal(false);
  receiptFormat: 'thermal' | 'a4' = 'thermal';
  currentInvoice = signal<ClothSalesInvoice | null>(null);

  ngOnInit(): void {
    this.loadCatalogue();
    this.loadCategories();
    this.loadHeldBillsFromStorage();
  }

  loadCategories(): void {
    this.clothHubService.getCategories().subscribe({
      next: (res) => {
        if (res.data) this.categories.set(res.data);
      }
    });
  }

  loadCatalogue(): void {
    this.isLoadingItems.set(true);
    this.clothHubService.searchPosItems().subscribe({
      next: (res) => {
        this.isLoadingItems.set(false);
        if (res.data) {
          this.catalogueItems.set(res.data);
          this.filterCatalogue();
        }
      },
      error: () => {
        this.isLoadingItems.set(false);
      }
    });
  }

  filterCatalogue(): void {
    let items = this.catalogueItems();
    if (this.selectedCategoryId) {
      // Find category name to match
      const cat = this.categories().find(c => c.id === this.selectedCategoryId);
      if (cat) {
        items = items.filter(i => i.categoryName.toLowerCase() === cat.name.toLowerCase());
      }
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      items = items.filter(i =>
        i.productName.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q) ||
        i.brandName.toLowerCase().includes(q) ||
        i.sizeName.toLowerCase().includes(q) ||
        i.colourName.toLowerCase().includes(q)
      );
    }
    this.filteredItems.set(items);
  }

  selectCategory(catId: string | null): void {
    this.selectedCategoryId = catId;
    this.filterCatalogue();
  }

  // Barcode Fast Scan / Enter Key
  onBarcodeScan(): void {
    const term = this.barcodeTerm.trim();
    if (!term) return;

    this.clothHubService.lookupVariant(term).subscribe({
      next: (res) => {
        if (res.data) {
          this.addItemToCart(res.data);
          this.notify.success(`Scanned: ${res.data.productName} (${res.data.sizeName} / ${res.data.colourName})`);
        } else {
          this.notify.warning(`No garment found for barcode/SKU: ${term}`);
        }
        this.barcodeTerm = '';
        this.focusBarcodeInput();
      },
      error: () => {
        this.notify.error(`Item not found for: ${term}`);
        this.barcodeTerm = '';
        this.focusBarcodeInput();
      }
    });
  }

  focusBarcodeInput(): void {
    setTimeout(() => {
      if (this.barcodeInputRef?.nativeElement) {
        this.barcodeInputRef.nativeElement.focus();
      }
    }, 50);
  }

  // Cart Management
  addItemToCart(item: ClothPosLookupItem): void {
    const current = [...this.cart()];
    const existingIndex = current.findIndex(c => c.variantId === item.variantId);

    if (existingIndex >= 0) {
      const currentQty = current[existingIndex].quantity;
      if (currentQty + 1 > item.currentStock) {
        this.notify.warning(`Maximum available showroom stock is ${item.currentStock}`);
        return;
      }
      current[existingIndex].quantity += 1;
      current[existingIndex].lineTotal = (current[existingIndex].quantity * current[existingIndex].sellingPrice) - current[existingIndex].discountAmount;
    } else {
      if (item.currentStock <= 0) {
        this.notify.warning(`"${item.productName}" is out of stock!`);
        return;
      }
      current.push({
        variantId: item.variantId,
        productId: item.productId,
        productName: item.productName,
        brandName: item.brandName,
        categoryName: item.categoryName,
        sku: item.sku,
        barcode: item.barcode,
        sizeName: item.sizeName,
        colourName: item.colourName,
        colourHex: item.colourHex,
        mrp: item.mrp,
        sellingPrice: item.sellingPrice,
        maxStock: item.currentStock,
        quantity: 1,
        discountAmount: 0,
        gstRate: item.gstRate || 5,
        lineTotal: item.sellingPrice
      });
    }

    this.cart.set(current);
    this.recalcTotals();
  }

  incrementQty(index: number): void {
    const current = [...this.cart()];
    const item = current[index];
    if (item.quantity + 1 > item.maxStock) {
      this.notify.warning(`Cannot exceed available stock of ${item.maxStock}`);
      return;
    }
    item.quantity += 1;
    item.lineTotal = (item.quantity * item.sellingPrice) - item.discountAmount;
    this.cart.set(current);
    this.recalcTotals();
  }

  decrementQty(index: number): void {
    const current = [...this.cart()];
    if (current[index].quantity > 1) {
      current[index].quantity -= 1;
      current[index].lineTotal = (current[index].quantity * current[index].sellingPrice) - current[index].discountAmount;
      this.cart.set(current);
    } else {
      this.removeFromCart(index);
    }
    this.recalcTotals();
  }

  removeFromCart(index: number): void {
    const current = [...this.cart()];
    current.splice(index, 1);
    this.cart.set(current);
    this.recalcTotals();
  }

  clearCart(): void {
    this.cart.set([]);
    this.overallDiscount = 0;
    this.recalcTotals();
    this.focusBarcodeInput();
  }

  recalcTotals(): void {
    let pieces = 0;
    let itemsNetSum = 0;
    let totalTax = 0;

    for (const item of this.cart()) {
      pieces += item.quantity;
      item.lineTotal = Math.max(0, (item.quantity * item.sellingPrice) - (item.discountAmount || 0));
      itemsNetSum += item.lineTotal;

      // Extract GST portion from inclusive selling price
      const rate = item.gstRate || 5;
      const taxPart = item.lineTotal * (rate / (100 + rate));
      totalTax += taxPart;
    }

    const rawGrandTotal = Math.max(0, itemsNetSum - (this.overallDiscount || 0));
    const roundedGrandTotal = Math.round(rawGrandTotal);
    const roundOffDiff = roundedGrandTotal - rawGrandTotal;

    this.totalPieces.set(pieces);
    this.subTotal.set(Math.max(0, rawGrandTotal - totalTax));
    this.taxAmount.set(totalTax);
    this.roundOff.set(roundOffDiff);
    this.grandTotal.set(roundedGrandTotal);
  }

  // Parking / Holding Bills
  holdCurrentBill(): void {
    if (this.cart().length === 0) return;

    const heldBill: HeldBill = {
      id: Date.now().toString(),
      customerName: this.customerName || 'Walk-in Customer',
      customerPhone: this.customerPhone,
      heldAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      totalPieces: this.totalPieces(),
      grandTotal: this.grandTotal(),
      items: [...this.cart()]
    };

    const updated = [heldBill, ...this.heldBills()];
    this.heldBills.set(updated);
    this.saveHeldBillsToStorage(updated);

    this.clearCart();
    this.notify.info(`Bill held for ${heldBill.customerName}. Ready for next customer.`);
  }

  restoreHeldBill(index: number): void {
    const bills = [...this.heldBills()];
    const billToRestore = bills.splice(index, 1)[0];
    this.heldBills.set(bills);
    this.saveHeldBillsToStorage(bills);

    this.cart.set(billToRestore.items);
    this.customerName = billToRestore.customerName;
    this.customerPhone = billToRestore.customerPhone || '';
    this.recalcTotals();
    this.showHeldBillsModal.set(false);
    this.notify.success(`Restored bill for ${billToRestore.customerName}`);
  }

  discardHeldBill(index: number): void {
    const bills = [...this.heldBills()];
    bills.splice(index, 1);
    this.heldBills.set(bills);
    this.saveHeldBillsToStorage(bills);
  }

  toggleHeldBillsModal(): void {
    this.showHeldBillsModal.set(!this.showHeldBillsModal());
  }

  private saveHeldBillsToStorage(bills: HeldBill[]): void {
    try {
      localStorage.setItem('cloth_hub_held_bills', JSON.stringify(bills));
    } catch {}
  }

  private loadHeldBillsFromStorage(): void {
    try {
      const data = localStorage.getItem('cloth_hub_held_bills');
      if (data) {
        this.heldBills.set(JSON.parse(data));
      }
    } catch {}
  }

  // Checkout Flow
  openCheckoutModal(): void {
    if (this.cart().length === 0) return;
    this.amountReceived = this.grandTotal();
    this.recalcChange();
    this.showCheckoutModal.set(true);
  }

  setPaymentMode(mode: string): void {
    this.paymentMode = mode;
    if (mode !== 'Cash') {
      this.amountReceived = this.grandTotal();
      this.changeToReturn = 0;
    } else {
      this.recalcChange();
    }
  }

  setTenderExact(): void {
    this.amountReceived = this.grandTotal();
    this.recalcChange();
  }

  setTenderAmount(amount: number): void {
    this.amountReceived = amount;
    this.recalcChange();
  }

  roundUpToNext(val: number, step: number): number {
    return Math.ceil(val / step) * step;
  }

  recalcChange(): void {
    if (this.paymentMode === 'Cash') {
      this.changeToReturn = Math.max(0, (this.amountReceived || 0) - this.grandTotal());
    } else {
      this.changeToReturn = 0;
    }
  }

  submitAndPrintBill(): void {
    if (this.cart().length === 0) return;
    if (this.paymentMode === 'Cash' && this.amountReceived < this.grandTotal()) {
      this.notify.warning('Tender amount is less than grand total!');
      return;
    }

    this.isSubmitting.set(true);

    const itemsPayload: CreateClothSalesInvoiceItemRequest[] = this.cart().map(item => ({
      clothProductVariantId: item.variantId,
      quantity: item.quantity,
      discountAmount: item.discountAmount || 0
    }));

    const request: CreateClothSalesInvoiceRequest = {
      customerName: this.customerName || 'Walk-in Customer',
      customerPhone: this.customerPhone || undefined,
      discountAmount: this.overallDiscount || 0,
      paidAmount: this.paymentMode === 'Credit' ? 0 : this.grandTotal(),
      paymentMode: this.paymentMode,
      notes: this.checkoutNotes || undefined,
      items: itemsPayload
    };

    this.clothHubService.createSalesInvoice(request).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.showCheckoutModal.set(false);
        if (res.data) {
          this.currentInvoice.set(res.data);
          this.showReceiptModal.set(true);
          this.notify.success(`Invoice ${res.data.invoiceNumber} created!`);
          this.clearCart();
          this.loadCatalogue(); // Refresh inventory stock counters
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.notify.error(err.error?.message || 'Failed to complete billing transaction.');
      }
    });
  }

  closeReceiptModal(): void {
    this.showReceiptModal.set(false);
    this.currentInvoice.set(null);
    this.focusBarcodeInput();
  }

  triggerPrint(): void {
    window.print();
  }
}
