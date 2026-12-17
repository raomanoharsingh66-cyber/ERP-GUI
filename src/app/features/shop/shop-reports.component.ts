import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SalesService } from '../../core/services/sales.service';
import { PurchasesService } from '../../core/services/purchases.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-shop-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Shop Reports</h1>
          <p class="shop-subtitle">Select your filters, click Search to view data, and download to Excel.</p>
        </div>
        <button (click)="printReport()" class="btn-shop-outline">Print Page</button>
      </div>

      <!-- Report Tabs -->
      <div class="tab-bar">
        <button (click)="activeTab.set('purchase')" [class.tab-active]="activeTab() === 'purchase'" class="tab-btn">
          🛒 Purchase Report
        </button>
        <button (click)="activeTab.set('sales')" [class.tab-active]="activeTab() === 'sales'" class="tab-btn">
          🧾 Sales Report
        </button>
        <button (click)="activeTab.set('payment')" [class.tab-active]="activeTab() === 'payment'" class="tab-btn">
          💰 Customer Payment Report
        </button>
        <button (click)="activeTab.set('stock')" [class.tab-active]="activeTab() === 'stock'" class="tab-btn">
          📦 Stock Summary
        </button>
      </div>

      <!-- 1. PURCHASE REPORT -->
      @if (activeTab() === 'purchase') {
        <div class="shop-card">
          <div class="filter-row">
            <div class="filter-field">
              <label>From Date</label>
              <input type="date" [(ngModel)]="purFromInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>To Date</label>
              <input type="date" [(ngModel)]="purToInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>Supplier</label>
              <select [(ngModel)]="purSupplierInput" class="shop-input">
                <option value="">All Suppliers</option>
                @for (s of suppliers(); track s.id) {
                  <option [value]="s.id">{{ s.name }}</option>
                }
              </select>
            </div>
            <div class="filter-actions">
              <button (click)="searchPurchase()" class="btn-search">🔍 Search</button>
              <button (click)="clearPurchaseFilters()" class="btn-shop-outline">Reset</button>
              @if (purSearched()) {
                <button (click)="downloadPurchaseExcel()" class="btn-excel">⬇ Download Excel</button>
              }
            </div>
          </div>

          @if (!purSearched()) {
            <div class="prompt-box">Select filters above (or leave blank for all) and click <strong>Search</strong> to show Purchase Report data.</div>
          } @else {
            <div class="mini-totals">
              <span>Bills: <strong>{{ filteredPurchases().length }}</strong></span>
              <span>Total Purchase: <strong>₹{{ purchaseTotal().toLocaleString('en-IN') }}</strong></span>
              <span>Paid: <strong class="text-green">₹{{ purchasePaid().toLocaleString('en-IN') }}</strong></span>
              <span>Due: <strong class="text-rose">₹{{ purchaseDue().toLocaleString('en-IN') }}</strong></span>
            </div>

            <div class="table-wrap">
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Date</th>
                    <th>Supplier</th>
                    <th>Supplier Bill No</th>
                    <th class="text-right">Total</th>
                    <th class="text-right">Paid</th>
                    <th class="text-right">Due</th>
                  </tr>
                </thead>
                <tbody>
                  @for (b of filteredPurchases(); track b.id) {
                    <tr>
                      <td class="font-semibold">{{ b.billNumber }}</td>
                      <td>{{ b.billDate | date:'dd MMM yyyy' }}</td>
                      <td>{{ b.supplierName }}</td>
                      <td class="text-muted">{{ b.vendorInvoiceNumber || '-' }}</td>
                      <td class="text-right font-semibold">₹{{ (b.totalAmount || 0).toLocaleString('en-IN') }}</td>
                      <td class="text-right text-green">₹{{ (b.paidAmount || 0).toLocaleString('en-IN') }}</td>
                      <td class="text-right" [class.text-rose]="b.balanceAmount > 0">
                        ₹{{ (b.balanceAmount || 0).toLocaleString('en-IN') }}
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7" class="empty-cell">No purchase bills match your filter.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- 2. SALES REPORT -->
      @if (activeTab() === 'sales') {
        <div class="shop-card">
          <div class="filter-row">
            <div class="filter-field">
              <label>From Date</label>
              <input type="date" [(ngModel)]="salFromInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>To Date</label>
              <input type="date" [(ngModel)]="salToInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>Customer</label>
              <select [(ngModel)]="salCustomerInput" class="shop-input">
                <option value="">All Customers</option>
                @for (c of customers(); track c.id) {
                  <option [value]="c.id">{{ c.name }}</option>
                }
              </select>
            </div>
            <div class="filter-actions">
              <button (click)="searchSales()" class="btn-search">🔍 Search</button>
              <button (click)="clearSalesFilters()" class="btn-shop-outline">Reset</button>
              @if (salSearched()) {
                <button (click)="downloadSalesExcel()" class="btn-excel">⬇ Download Excel</button>
              }
            </div>
          </div>

          @if (!salSearched()) {
            <div class="prompt-box">Select filters above (or leave blank for all) and click <strong>Search</strong> to show Sales Report data.</div>
          } @else {
            <div class="mini-totals">
              <span>Bills: <strong>{{ filteredSales().length }}</strong></span>
              <span>Total Sales: <strong>₹{{ salesTotal().toLocaleString('en-IN') }}</strong></span>
              <span>Received: <strong class="text-green">₹{{ salesPaid().toLocaleString('en-IN') }}</strong></span>
              <span>Due: <strong class="text-rose">₹{{ salesDue().toLocaleString('en-IN') }}</strong></span>
            </div>

            <div class="table-wrap">
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th class="text-right">Total</th>
                    <th class="text-right">Paid</th>
                    <th class="text-right">Due</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (inv of filteredSales(); track inv.id) {
                    <tr>
                      <td class="font-semibold">{{ inv.invoiceNumber }}</td>
                      <td>{{ inv.invoiceDate | date:'dd MMM yyyy' }}</td>
                      <td>{{ inv.customerName || 'Walk-in' }}</td>
                      <td class="text-right font-semibold">₹{{ (inv.totalAmount || 0).toLocaleString('en-IN') }}</td>
                      <td class="text-right text-green">₹{{ (inv.paidAmount || 0).toLocaleString('en-IN') }}</td>
                      <td class="text-right" [class.text-rose]="inv.balanceAmount > 0">
                        ₹{{ (inv.balanceAmount || 0).toLocaleString('en-IN') }}
                      </td>
                      <td>
                        <span class="status-pill" [class.pill-paid]="inv.balanceAmount <= 0" [class.pill-due]="inv.balanceAmount > 0">
                          {{ inv.balanceAmount <= 0 ? 'Clear' : 'Due' }}
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7" class="empty-cell">No sales bills match your filter.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- 3. CUSTOMER PAYMENT REPORT -->
      @if (activeTab() === 'payment') {
        <div class="shop-card">
          <div class="filter-row">
            <div class="filter-field">
              <label>From Date</label>
              <input type="date" [(ngModel)]="payFromInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>To Date</label>
              <input type="date" [(ngModel)]="payToInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>Customer Name Search</label>
              <input
                type="text"
                [(ngModel)]="payCustomerInput"
                placeholder="Type customer name..."
                class="shop-input" />
            </div>
            <div class="filter-field">
              <label>Payment Status</label>
              <select [(ngModel)]="payStatusInput" class="shop-input">
                <option value="all">All (Clear + Due)</option>
                <option value="clear">Payment Clear</option>
                <option value="due">Due Payment</option>
              </select>
            </div>
            <div class="filter-actions">
              <button (click)="searchPayment()" class="btn-search">🔍 Search</button>
              <button (click)="clearPaymentFilters()" class="btn-shop-outline">Reset</button>
              @if (paySearched()) {
                <button (click)="downloadPaymentExcel()" class="btn-excel">⬇ Download Excel</button>
              }
            </div>
          </div>

          @if (!paySearched()) {
            <div class="prompt-box">Select filters above (or leave blank for all) and click <strong>Search</strong> to show Customer Payment Report data.</div>
          } @else {
            <div class="mini-totals">
              <span>Records: <strong>{{ filteredPayments().length }}</strong></span>
              <span>Total Bill Amount: <strong>₹{{ paymentBillTotal().toLocaleString('en-IN') }}</strong></span>
              <span>Total Paid: <strong class="text-green">₹{{ paymentPaidTotal().toLocaleString('en-IN') }}</strong></span>
              <span>Total Due: <strong class="text-rose">₹{{ paymentDueTotal().toLocaleString('en-IN') }}</strong></span>
            </div>

            <div class="table-wrap">
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Date</th>
                    <th>Customer Name</th>
                    <th class="text-right">Bill Amount</th>
                    <th class="text-right">Paid Amount</th>
                    <th class="text-right">Due Amount</th>
                    <th>Payment Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (inv of filteredPayments(); track inv.id) {
                    <tr>
                      <td class="font-semibold">{{ inv.invoiceNumber }}</td>
                      <td>{{ inv.invoiceDate | date:'dd MMM yyyy' }}</td>
                      <td class="font-medium">{{ inv.customerName || 'Walk-in' }}</td>
                      <td class="text-right">₹{{ (inv.totalAmount || 0).toLocaleString('en-IN') }}</td>
                      <td class="text-right text-green font-semibold">₹{{ (inv.paidAmount || 0).toLocaleString('en-IN') }}</td>
                      <td class="text-right font-semibold" [class.text-rose]="inv.balanceAmount > 0">
                        ₹{{ (inv.balanceAmount || 0).toLocaleString('en-IN') }}
                      </td>
                      <td>
                        <span class="status-pill" [class.pill-paid]="inv.balanceAmount <= 0" [class.pill-due]="inv.balanceAmount > 0">
                          {{ inv.balanceAmount <= 0 ? 'Payment Clear' : 'Due Payment' }}
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7" class="empty-cell">No customer payment records match your filter.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- 4. STOCK SUMMARY -->
      @if (activeTab() === 'stock') {
        <div class="shop-card">
          <div class="card-head-row">
            <div>
              <h3 class="card-title">Stock Valuation Summary</h3>
              <p class="sub-info">Total Stock Value (At Cost): <strong>₹{{ stockValue().toLocaleString('en-IN') }}</strong></p>
            </div>
            <button (click)="downloadStockExcel()" class="btn-excel">⬇ Download Excel</button>
          </div>
          <div class="table-wrap">
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th class="text-right">Qty in Stock</th>
                  <th class="text-right">Cost Price</th>
                  <th class="text-right">Selling Price</th>
                  <th class="text-right">Stock Value</th>
                </tr>
              </thead>
              <tbody>
                @for (p of products(); track p.id) {
                  <tr>
                    <td class="font-semibold">{{ p.name }}</td>
                    <td class="text-right">{{ p.totalStockQuantity || 0 }}</td>
                    <td class="text-right">₹{{ (p.purchasePrice || 0).toLocaleString('en-IN') }}</td>
                    <td class="text-right">₹{{ (p.sellingPrice || 0).toLocaleString('en-IN') }}</td>
                    <td class="text-right font-semibold">
                      ₹{{ ((p.totalStockQuantity || 0) * (p.purchasePrice || 0)).toLocaleString('en-IN') }}
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="empty-cell">No products found.</td></tr>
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
    .btn-shop-outline { background: #fff; color: #0f172a; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: 1px solid #cbd5e1; cursor: pointer; }
    .btn-shop-outline:hover { background: #f8fafc; }

    .tab-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; background: #fff; padding: 0.5rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .tab-btn { padding: 0.6rem 1.05rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-btn:hover { background: #f1f5f9; color: #0f172a; }
    .tab-active { background: #eff6ff !important; color: #1d4ed8 !important; }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; }
    .filter-row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; background: #f8fafc; padding: 0.9rem; border-radius: 10px; border: 1px solid #e2e8f0; }
    .filter-field { display: flex; flex-direction: column; gap: 0.3rem; min-width: 165px; flex: 1; }
    .filter-field label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .shop-input { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }
    .filter-actions { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }

    .btn-search { background: #2563eb; color: #fff; padding: 0.58rem 1.15rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: none; cursor: pointer; white-space: nowrap; }
    .btn-search:hover { background: #1d4ed8; }
    .btn-excel { background: #15803d; color: #fff; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: none; cursor: pointer; white-space: nowrap; }
    .btn-excel:hover { background: #166534; }

    .prompt-box { text-align: center; padding: 2.25rem 1rem; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; color: #475569; font-size: 0.925rem; }

    .mini-totals { display: flex; flex-wrap: wrap; gap: 1.25rem; font-size: 0.9rem; color: #334155; padding: 0.25rem; }
    .table-wrap { overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.65rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-medium { font-weight: 500; }
    .font-semibold { font-weight: 600; }
    .text-muted { color: #64748b; }
    .text-green { color: #15803d; }
    .text-rose { color: #dc2626; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }

    .status-pill { padding: 0.2rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; white-space: nowrap; }
    .pill-paid { background: #dcfce7; color: #15803d; }
    .pill-due { background: #fee2e2; color: #b91c1c; }

    .card-head-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0; }
    .sub-info { margin: 0.25rem 0 0; font-size: 0.875rem; color: #475569; }
  `]
})
export class ShopReportsComponent implements OnInit {
  private salesService = inject(SalesService);
  private purchasesService = inject(PurchasesService);
  private api = inject(ApiService);

  activeTab = signal<'purchase' | 'sales' | 'payment' | 'stock'>('purchase');

  purchases = signal<any[]>([]);
  sales = signal<any[]>([]);
  suppliers = signal<any[]>([]);
  customers = signal<any[]>([]);
  products = signal<any[]>([]);

  // Purchase filter inputs & applied state
  purFromInput = '';
  purToInput = '';
  purSupplierInput = '';
  purSearched = signal(false);
  purFrom = signal('');
  purTo = signal('');
  purSupplierId = signal('');

  // Sales filter inputs & applied state
  salFromInput = '';
  salToInput = '';
  salCustomerInput = '';
  salSearched = signal(false);
  salFrom = signal('');
  salTo = signal('');
  salCustomerId = signal('');

  // Customer Payment filter inputs & applied state
  payFromInput = '';
  payToInput = '';
  payCustomerInput = '';
  payStatusInput: 'all' | 'clear' | 'due' = 'all';
  paySearched = signal(false);
  payFrom = signal('');
  payTo = signal('');
  payCustomerSearch = signal('');
  payStatus = signal<'all' | 'clear' | 'due'>('all');

  filteredPurchases = computed(() => {
    if (!this.purSearched()) return [];
    const from = this.purFrom();
    const to = this.purTo();
    const sup = this.purSupplierId();
    return this.purchases().filter(b => {
      const d = (b.billDate || '').slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (sup && b.supplierId !== sup) return false;
      return true;
    });
  });

  purchaseTotal = computed(() => this.filteredPurchases().reduce((s, b) => s + (b.totalAmount || 0), 0));
  purchasePaid = computed(() => this.filteredPurchases().reduce((s, b) => s + (b.paidAmount || 0), 0));
  purchaseDue = computed(() => this.filteredPurchases().reduce((s, b) => s + (b.balanceAmount || 0), 0));

  filteredSales = computed(() => {
    if (!this.salSearched()) return [];
    const from = this.salFrom();
    const to = this.salTo();
    const cust = this.salCustomerId();
    return this.sales().filter(inv => {
      const d = (inv.invoiceDate || '').slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (cust && inv.customerId !== cust) return false;
      return true;
    });
  });

  salesTotal = computed(() => this.filteredSales().reduce((s, i) => s + (i.totalAmount || 0), 0));
  salesPaid = computed(() => this.filteredSales().reduce((s, i) => s + (i.paidAmount || 0), 0));
  salesDue = computed(() => this.filteredSales().reduce((s, i) => s + (i.balanceAmount || 0), 0));

  filteredPayments = computed(() => {
    if (!this.paySearched()) return [];
    const from = this.payFrom();
    const to = this.payTo();
    const q = this.payCustomerSearch().trim().toLowerCase();
    const status = this.payStatus();

    return this.sales().filter(inv => {
      const d = (inv.invoiceDate || '').slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (q && !(inv.customerName || 'Walk-in').toLowerCase().includes(q)) return false;
      const isClear = (inv.balanceAmount || 0) <= 0;
      if (status === 'clear' && !isClear) return false;
      if (status === 'due' && isClear) return false;
      return true;
    });
  });

  paymentBillTotal = computed(() => this.filteredPayments().reduce((s, i) => s + (i.totalAmount || 0), 0));
  paymentPaidTotal = computed(() => this.filteredPayments().reduce((s, i) => s + (i.paidAmount || 0), 0));
  paymentDueTotal = computed(() => this.filteredPayments().reduce((s, i) => s + (i.balanceAmount || 0), 0));

  stockValue = computed(() =>
    this.products().reduce((s, p) => s + (p.totalStockQuantity || 0) * (p.purchasePrice || 0), 0)
  );

  ngOnInit(): void {
    this.purchasesService.getBills(undefined, undefined, 1, 500).subscribe({
      next: (res) => {
        if (res.data?.items) this.purchases.set(res.data.items);
      }
    });

    this.purchasesService.getSuppliers(undefined, true, 1, 200).subscribe({
      next: (res) => {
        if (res.data?.items) this.suppliers.set(res.data.items);
      }
    });

    this.salesService.getInvoices(undefined, undefined, 1, 500).subscribe({
      next: (res) => {
        if (res.data?.items) this.sales.set(res.data.items);
      }
    });

    this.salesService.getCustomers(undefined, true, 1, 200).subscribe({
      next: (res) => {
        if (res.data?.items) this.customers.set(res.data.items);
      }
    });

    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.products.set(items);
      }
    });
  }

  searchPurchase(): void {
    this.purFrom.set(this.purFromInput);
    this.purTo.set(this.purToInput);
    this.purSupplierId.set(this.purSupplierInput);
    this.purSearched.set(true);
  }

  clearPurchaseFilters(): void {
    this.purFromInput = '';
    this.purToInput = '';
    this.purSupplierInput = '';
    this.purFrom.set('');
    this.purTo.set('');
    this.purSupplierId.set('');
    this.purSearched.set(false);
  }

  searchSales(): void {
    this.salFrom.set(this.salFromInput);
    this.salTo.set(this.salToInput);
    this.salCustomerId.set(this.salCustomerInput);
    this.salSearched.set(true);
  }

  clearSalesFilters(): void {
    this.salFromInput = '';
    this.salToInput = '';
    this.salCustomerInput = '';
    this.salFrom.set('');
    this.salTo.set('');
    this.salCustomerId.set('');
    this.salSearched.set(false);
  }

  searchPayment(): void {
    this.payFrom.set(this.payFromInput);
    this.payTo.set(this.payToInput);
    this.payCustomerSearch.set(this.payCustomerInput);
    this.payStatus.set(this.payStatusInput);
    this.paySearched.set(true);
  }

  clearPaymentFilters(): void {
    this.payFromInput = '';
    this.payToInput = '';
    this.payCustomerInput = '';
    this.payStatusInput = 'all';
    this.payFrom.set('');
    this.payTo.set('');
    this.payCustomerSearch.set('');
    this.payStatus.set('all');
    this.paySearched.set(false);
  }

  downloadPurchaseExcel(): void {
    const headers = ['Bill No', 'Date', 'Supplier', 'Supplier Bill No', 'Total Amount', 'Paid Amount', 'Due Amount'];
    const rows = this.filteredPurchases().map(b => [
      b.billNumber,
      (b.billDate || '').slice(0, 10),
      b.supplierName,
      b.vendorInvoiceNumber || '-',
      b.totalAmount || 0,
      b.paidAmount || 0,
      b.balanceAmount || 0
    ]);
    this.exportCsv('Purchase_Report.csv', headers, rows);
  }

  downloadSalesExcel(): void {
    const headers = ['Bill No', 'Date', 'Customer', 'Total Amount', 'Paid Amount', 'Due Amount', 'Status'];
    const rows = this.filteredSales().map(inv => [
      inv.invoiceNumber,
      (inv.invoiceDate || '').slice(0, 10),
      inv.customerName || 'Walk-in',
      inv.totalAmount || 0,
      inv.paidAmount || 0,
      inv.balanceAmount || 0,
      (inv.balanceAmount || 0) <= 0 ? 'Clear' : 'Due'
    ]);
    this.exportCsv('Sales_Report.csv', headers, rows);
  }

  downloadPaymentExcel(): void {
    const headers = ['Bill No', 'Date', 'Customer Name', 'Bill Amount', 'Paid Amount', 'Due Amount', 'Payment Status'];
    const rows = this.filteredPayments().map(inv => [
      inv.invoiceNumber,
      (inv.invoiceDate || '').slice(0, 10),
      inv.customerName || 'Walk-in',
      inv.totalAmount || 0,
      inv.paidAmount || 0,
      inv.balanceAmount || 0,
      (inv.balanceAmount || 0) <= 0 ? 'Payment Clear' : 'Due Payment'
    ]);
    this.exportCsv('Customer_Payment_Report.csv', headers, rows);
  }

  downloadStockExcel(): void {
    const headers = ['Product', 'SKU', 'Qty in Stock', 'Cost Price', 'Selling Price', 'Stock Value'];
    const rows = this.products().map(p => [
      p.name,
      p.sku || '',
      p.totalStockQuantity || 0,
      p.purchasePrice || 0,
      p.sellingPrice || 0,
      (p.totalStockQuantity || 0) * (p.purchasePrice || 0)
    ]);
    this.exportCsv('Stock_Summary_Report.csv', headers, rows);
  }

  private exportCsv(filename: string, headers: string[], rows: any[][]): void {
    const escape = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvContent = '\uFEFF' + [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  printReport(): void {
    window.print();
  }
}
