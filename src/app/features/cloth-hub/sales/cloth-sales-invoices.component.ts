import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothSalesInvoice,
  ClothSalesSummary
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-sales-invoices',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="invoices-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; RETAIL SALES</span>
          </div>
          <h1 class="page-title mt-1">Sales Invoices & POS Register</h1>
          <p class="page-subtitle">Track counter billing history, reprint customer receipts, and review cash/digital payment collections.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/sales/returns" class="btn btn-secondary">
            <span>↩️ Sales Returns & Exchanges</span>
          </a>
          <a routerLink="/cloth-hub/sales/pos" class="btn btn-primary">
            <span>⚡ Open POS Terminal</span>
          </a>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-emerald">💰</div>
          <div class="kpi-body">
            <span class="kpi-label">Today's Retail Sales</span>
            <div class="kpi-value text-emerald">₹{{ summary()?.todaySalesTotal || 0 | number:'1.2-2' }}</div>
            <span class="kpi-sub">{{ summary()?.todayBillsCount || 0 }} bills today</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-blue">👕</div>
          <div class="kpi-body">
            <span class="kpi-label">Garments Sold Today</span>
            <div class="kpi-value text-blue">{{ summary()?.todayGarmentsSold || 0 }} Pcs</div>
            <span class="kpi-sub">Across all sizes & colours</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-purple">💵</div>
          <div class="kpi-body">
            <span class="kpi-label">Cash vs Digital Collections</span>
            <div class="kpi-split-vals">
              <span class="cash-val">Cash: ₹{{ summary()?.cashSalesTotal || 0 | number:'1.0-0' }}</span>
              <span class="dig-val">UPI/Card: ₹{{ summary()?.digitalSalesTotal || 0 | number:'1.0-0' }}</span>
            </div>
            <span class="kpi-sub" *ngIf="(summary()?.creditSalesTotal || 0) > 0">
              Store Credit: ₹{{ summary()?.creditSalesTotal || 0 | number:'1.0-0' }}
            </span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-amber">📑</div>
          <div class="kpi-body">
            <span class="kpi-label">Total Invoices</span>
            <div class="kpi-value text-amber">{{ summary()?.totalInvoicesCount || 0 }}</div>
            <span class="kpi-sub">Lifetime billing transactions</span>
          </div>
        </div>
      </div>

      <!-- Invoices Filter & Search Bar -->
      <div class="glass-card filter-toolbar">
        <div class="search-wrap">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            class="form-input search-input"
            placeholder="Search by invoice number, customer name, mobile..."
            [(ngModel)]="searchTerm"
            (input)="onSearchChange()"
          />
        </div>

        <div class="date-filters">
          <button
            class="filter-pill"
            [class.active]="activeDateFilter === 'all'"
            (click)="setDateFilter('all')"
          >
            All Time
          </button>
          <button
            class="filter-pill"
            [class.active]="activeDateFilter === 'today'"
            (click)="setDateFilter('today')"
          >
            Today
          </button>
          <button
            class="filter-pill"
            [class.active]="activeDateFilter === 'yesterday'"
            (click)="setDateFilter('yesterday')"
          >
            Yesterday
          </button>
          <button
            class="filter-pill"
            [class.active]="activeDateFilter === 'week'"
            (click)="setDateFilter('week')"
          >
            Last 7 Days
          </button>
        </div>
      </div>

      <!-- Invoices List Table -->
      <div class="glass-card table-card">
        <div class="table-responsive" *ngIf="!isLoading(); else loadingTpl">
          <table class="data-table" *ngIf="invoices().length > 0; else noInvoicesTpl">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date & Time</th>
                <th>Customer</th>
                <th>Mobile</th>
                <th class="text-center">Items (Qty)</th>
                <th>Pay Mode</th>
                <th class="text-right">Subtotal</th>
                <th class="text-right">Tax (GST)</th>
                <th class="text-right">Net Amount</th>
                <th>Status</th>
                <th class="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let inv of invoices()">
                <td>
                  <span class="inv-number font-bold text-primary">{{ inv.invoiceNumber }}</span>
                </td>
                <td class="text-muted text-sm">
                  {{ inv.invoiceDate | date:'dd MMM yyyy, HH:mm' }}
                </td>
                <td>
                  <span class="font-medium text-white">{{ inv.customerName }}</span>
                </td>
                <td class="text-muted text-sm">
                  {{ inv.customerPhone || '—' }}
                </td>
                <td class="text-center">
                  <span class="badge-qty">{{ inv.totalPieces }} Pcs</span>
                </td>
                <td>
                  <span
                    class="pay-mode-badge"
                    [class.cash]="inv.paymentMode === 'Cash'"
                    [class.upi]="inv.paymentMode === 'UPI'"
                    [class.card]="inv.paymentMode === 'Card'"
                    [class.credit]="inv.paymentMode === 'Credit'"
                  >
                    {{ inv.paymentMode }}
                  </span>
                </td>
                <td class="text-right text-muted">
                  ₹{{ inv.subTotal | number:'1.2-2' }}
                </td>
                <td class="text-right text-muted">
                  ₹{{ inv.taxAmount | number:'1.2-2' }}
                </td>
                <td class="text-right">
                  <strong class="text-emerald font-bold">₹{{ inv.grandTotal | number:'1.2-2' }}</strong>
                </td>
                <td>
                  <span class="status-pill status-completed">{{ inv.status }}</span>
                </td>
                <td class="text-center">
                  <div class="table-actions">
                    <button
                      class="btn-icon"
                      (click)="viewInvoiceDetails(inv)"
                      title="View & Reprint Invoice"
                    >
                      👁️
                    </button>
                    <button
                      class="btn-icon"
                      (click)="reprintThermal(inv)"
                      title="Quick Print Thermal Receipt"
                    >
                      🖨️
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <ng-template #noInvoicesTpl>
            <div class="empty-state">
              <span class="empty-icon">🧾</span>
              <h3>No Sales Invoices Found</h3>
              <p>No billing records match your filters or no sales have been recorded yet.</p>
              <a routerLink="/cloth-hub/sales/pos" class="btn btn-primary mt-2">
                <span>Start Billing on POS</span>
              </a>
            </div>
          </ng-template>
        </div>

        <ng-template #loadingTpl>
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Loading sales register...</span>
          </div>
        </ng-template>
      </div>

      <!-- INVOICE DETAILS & REPRINT MODAL -->
      <div class="modal-backdrop" *ngIf="selectedInvoice()">
        <div class="modal-card invoice-modal animate-scale-up">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">Invoice #{{ selectedInvoice()?.invoiceNumber }}</h3>
              <p class="modal-subtitle">Billed on {{ selectedInvoice()?.invoiceDate | date:'dd MMM yyyy, HH:mm' }} &bull; Cashier: {{ selectedInvoice()?.cashierName || 'Admin' }}</p>
            </div>
            <button class="modal-close" (click)="selectedInvoice.set(null)">✕</button>
          </div>

          <div class="modal-body">
            <!-- Customer & Payment Details -->
            <div class="invoice-summary-grid">
              <div class="summary-box">
                <span class="label">Customer Name</span>
                <span class="value">{{ selectedInvoice()?.customerName }}</span>
              </div>
              <div class="summary-box">
                <span class="label">Customer Mobile</span>
                <span class="value">{{ selectedInvoice()?.customerPhone || 'Not provided' }}</span>
              </div>
              <div class="summary-box">
                <span class="label">Payment Mode</span>
                <span class="value font-bold text-primary">{{ selectedInvoice()?.paymentMode }}</span>
              </div>
              <div class="summary-box">
                <span class="label">Total Garments</span>
                <span class="value text-emerald font-bold">{{ selectedInvoice()?.totalPieces }} Pieces</span>
              </div>
            </div>

            <!-- Items Breakdown Table -->
            <h4 class="section-title mt-4">Garment Line Items</h4>
            <table class="data-table items-table">
              <thead>
                <tr>
                  <th>Garment / Style</th>
                  <th>SKU</th>
                  <th class="text-center">Size</th>
                  <th class="text-center">Colour</th>
                  <th class="text-right">Qty</th>
                  <th class="text-right">Unit Rate</th>
                  <th class="text-right">Discount</th>
                  <th class="text-right">GST %</th>
                  <th class="text-right">Line Total</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of selectedInvoice()?.items">
                  <td><strong>{{ item.itemDescription }}</strong></td>
                  <td class="font-mono text-xs text-muted">{{ item.sku }}</td>
                  <td class="text-center"><span class="size-tag">{{ item.sizeName }}</span></td>
                  <td class="text-center">{{ item.colourName }}</td>
                  <td class="text-right font-bold">{{ item.quantity }}</td>
                  <td class="text-right">₹{{ item.unitSellingPrice | number:'1.2-2' }}</td>
                  <td class="text-right text-amber">₹{{ item.discountAmount | number:'1.2-2' }}</td>
                  <td class="text-right">{{ item.gstRate }}%</td>
                  <td class="text-right font-bold text-white">₹{{ item.lineTotal | number:'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>

            <!-- Financial Totals Block -->
            <div class="invoice-financials">
              <div class="financial-line">
                <span>Taxable Subtotal:</span>
                <span>₹{{ selectedInvoice()?.subTotal | number:'1.2-2' }}</span>
              </div>
              <div class="financial-line" *ngIf="(selectedInvoice()?.discountAmount || 0) > 0">
                <span>Discount Allowed:</span>
                <span>-₹{{ selectedInvoice()?.discountAmount | number:'1.2-2' }}</span>
              </div>
              <div class="financial-line">
                <span>GST Tax (SGST + CGST):</span>
                <span>₹{{ selectedInvoice()?.taxAmount | number:'1.2-2' }}</span>
              </div>
              <div class="financial-line" *ngIf="(selectedInvoice()?.roundOff || 0) !== 0">
                <span>Round Off:</span>
                <span>₹{{ selectedInvoice()?.roundOff | number:'1.2-2' }}</span>
              </div>
              <div class="financial-line grand-total-highlight">
                <span>Grand Total:</span>
                <span class="text-emerald">₹{{ selectedInvoice()?.grandTotal | number:'1.2-2' }}</span>
              </div>
              <div class="financial-line">
                <span>Amount Paid:</span>
                <span>₹{{ selectedInvoice()?.paidAmount | number:'1.2-2' }}</span>
              </div>
              <div class="financial-line" *ngIf="(selectedInvoice()?.changeReturned || 0) > 0">
                <span>Change Returned:</span>
                <span>₹{{ selectedInvoice()?.changeReturned | number:'1.2-2' }}</span>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="selectedInvoice.set(null)">Close</button>
            <button class="btn btn-primary" (click)="printCurrentInvoice()">
              <span>🖨️ Print Invoice Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .invoices-page {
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
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.25);
      color: #818cf8;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .pill-dot {
      width: 6px;
      height: 6px;
      background: #818cf8;
      border-radius: 50%;
    }

    .page-title {
      font-size: 1.75rem;
      font-weight: 800;
      color: #f8fafc;
      margin: 0;
    }

    .page-subtitle {
      color: #94a3b8;
      font-size: 0.88rem;
      margin: 4px 0 0;
    }

    .header-actions {
      display: flex;
      gap: 12px;
    }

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

    .bg-emerald { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .bg-blue { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .bg-purple { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
    .bg-amber { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }

    .kpi-label { font-size: 0.75rem; color: #94a3b8; font-weight: 500; }
    .kpi-value { font-size: 1.4rem; font-weight: 800; line-height: 1.2; margin: 2px 0; }
    .kpi-sub { font-size: 0.72rem; color: #64748b; }

    .kpi-split-vals {
      display: flex;
      flex-direction: column;
      font-size: 0.8rem;
      font-weight: 700;
      margin: 2px 0;
    }
    .cash-val { color: #34d399; }
    .dig-val { color: #38bdf8; }

    .text-emerald { color: #34d399; }
    .text-blue { color: #38bdf8; }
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

    .search-wrap {
      position: relative;
      flex: 1;
      max-width: 440px;
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 0.9rem;
      opacity: 0.6;
    }

    .search-input {
      width: 100%;
      padding-left: 36px;
      height: 38px;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: #fff;
    }

    .date-filters {
      display: flex;
      gap: 8px;
    }

    .filter-pill {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .filter-pill:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
    }

    .filter-pill.active {
      background: #4f46e5;
      border-color: #6366f1;
      color: #fff;
      font-weight: 600;
    }

    /* TABLE CARD */
    .table-card {
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }

    .table-responsive {
      overflow-x: auto;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
    }

    .data-table th {
      padding: 12px 16px;
      background: rgba(15, 23, 42, 0.5);
      color: #94a3b8;
      font-weight: 600;
      text-align: left;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .data-table td {
      padding: 12px 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      vertical-align: middle;
    }

    .badge-qty {
      background: rgba(56, 189, 248, 0.15);
      color: #38bdf8;
      padding: 3px 8px;
      border-radius: 6px;
      font-weight: 700;
      font-size: 0.75rem;
    }

    .pay-mode-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.72rem;
      font-weight: 700;
    }

    .pay-mode-badge.cash { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .pay-mode-badge.upi { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .pay-mode-badge.card { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
    .pay-mode-badge.credit { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }

    .status-completed {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 0.72rem;
      font-weight: 600;
    }

    .table-actions {
      display: flex;
      justify-content: center;
      gap: 8px;
    }

    .btn-icon {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 0.95rem;
      transition: background 0.15s;
    }

    .btn-icon:hover {
      background: rgba(255, 255, 255, 0.15);
    }

    .size-tag {
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #38bdf8;
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 0.75rem;
    }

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
      max-width: 780px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.6);
      overflow: hidden;
    }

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
      padding: 20px;
      overflow-y: auto;
    }

    .invoice-summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
    }

    .summary-box {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 10px 12px;
      border-radius: 8px;
    }

    .summary-box .label { display: block; font-size: 0.7rem; color: #94a3b8; margin-bottom: 2px; }
    .summary-box .value { font-size: 0.95rem; font-weight: 600; color: #f1f5f9; }

    .section-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #cbd5e1;
      margin-bottom: 10px;
    }

    .items-table {
      margin-bottom: 16px;
    }

    .invoice-financials {
      margin-left: auto;
      max-width: 320px;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 14px;
      border-radius: 8px;
    }

    .financial-line {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: #94a3b8;
      margin-bottom: 4px;
    }

    .grand-total-highlight {
      font-size: 1.1rem;
      font-weight: 800;
      color: #fff;
      border-top: 1px solid rgba(255, 255, 255, 0.15);
      padding-top: 6px;
      margin-top: 6px;
    }

    .modal-footer {
      padding: 14px 22px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .empty-state {
      padding: 48px 24px;
      text-align: center;
      color: #64748b;
    }

    .empty-icon { font-size: 3rem; margin-bottom: 8px; display: block; }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      color: #94a3b8;
    }
  `]
})
export class ClothSalesInvoicesComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);

  invoices = signal<ClothSalesInvoice[]>([]);
  summary = signal<ClothSalesSummary | null>(null);
  isLoading = signal(false);

  // Filters
  searchTerm = '';
  activeDateFilter: 'all' | 'today' | 'yesterday' | 'week' = 'all';

  // Modal
  selectedInvoice = signal<ClothSalesInvoice | null>(null);

  ngOnInit(): void {
    this.loadSummary();
    this.loadInvoices();
  }

  loadSummary(): void {
    this.clothHubService.getSalesSummary().subscribe({
      next: (res) => {
        if (res.data) this.summary.set(res.data);
      }
    });
  }

  loadInvoices(): void {
    this.isLoading.set(true);

    let fromDate: string | undefined;
    let toDate: string | undefined;
    const now = new Date();

    if (this.activeDateFilter === 'today') {
      const todayStr = now.toISOString().split('T')[0];
      fromDate = todayStr;
      toDate = todayStr;
    } else if (this.activeDateFilter === 'yesterday') {
      const yest = new Date(now.setDate(now.getDate() - 1));
      const yestStr = yest.toISOString().split('T')[0];
      fromDate = yestStr;
      toDate = yestStr;
    } else if (this.activeDateFilter === 'week') {
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      fromDate = weekAgo.toISOString().split('T')[0];
    }

    this.clothHubService.getSalesInvoices(fromDate, toDate, this.searchTerm.trim() || undefined).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) this.invoices.set(res.data);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  setDateFilter(filter: 'all' | 'today' | 'yesterday' | 'week'): void {
    this.activeDateFilter = filter;
    this.loadInvoices();
  }

  onSearchChange(): void {
    this.loadInvoices();
  }

  viewInvoiceDetails(inv: ClothSalesInvoice): void {
    this.selectedInvoice.set(inv);
  }

  reprintThermal(inv: ClothSalesInvoice): void {
    this.selectedInvoice.set(inv);
    setTimeout(() => {
      window.print();
    }, 150);
  }

  printCurrentInvoice(): void {
    window.print();
  }
}
