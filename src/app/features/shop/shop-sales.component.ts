import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { SalesService } from '../../core/services/sales.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { NotificationService } from '../../core/services/notification.service';

interface BillLine {
  productId: string;
  name: string;
  price: number;
  qty: number;
  taxRate: number;
}

interface PrintableBill {
  billNo: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  paymentStatus: string;
  notes?: string;
  items: { name: string; qty: number; price: number; total: number }[];
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
}

@Component({
  selector: 'app-shop-sales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Sales & Billing</h1>
          <p class="shop-subtitle">Create a simple customer bill, print receipt, or view past sales.</p>
        </div>
        <div class="tab-pills">
          <button (click)="activeTab.set('new')" [class.tab-active]="activeTab() === 'new'" class="tab-btn">
            + New Sale Bill
          </button>
          <button (click)="activeTab.set('history')" [class.tab-active]="activeTab() === 'history'" class="tab-btn">
            Sales History ({{ invoices().length }})
          </button>
        </div>
      </div>

      @if (activeTab() === 'new') {
        <div class="billing-grid">
          <!-- Left: Add Items -->
          <div class="shop-card">
            <h3 class="card-title">1. Add Products to Bill</h3>
            <input
              type="text"
              [(ngModel)]="productSearch"
              (ngModelChange)="searchSignal.set($event)"
              placeholder="Search product by name or SKU..."
              class="shop-input mb-3" />

            <div class="quick-products">
              @for (p of filteredProducts().slice(0, 12); track p.id) {
                <button type="button" (click)="addItem(p)" class="product-chip">
                  <div class="chip-name">{{ p.name }}</div>
                  <div class="chip-meta">
                    <span>₹{{ p.sellingPrice }}</span>
                    <span class="chip-stock" [class.low]="(p.totalStockQuantity || 0) <= 0">
                      Stock: {{ p.totalStockQuantity || 0 }}
                    </span>
                  </div>
                </button>
              }
            </div>

            <h3 class="card-title mt-4">2. Bill Items</h3>
            @if (lines().length === 0) {
              <div class="empty-bill">Click any product above to add it to the bill.</div>
            } @else {
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th style="width: 90px;">Qty</th>
                    <th style="width: 110px;">Price (₹)</th>
                    <th class="text-right">Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (line of lines(); track line.productId; let i = $index) {
                    <tr>
                      <td class="font-medium">{{ line.name }}</td>
                      <td>
                        <input type="number" min="1" [(ngModel)]="line.qty" (ngModelChange)="recalc()" class="mini-input" />
                      </td>
                      <td>
                        <input type="number" min="0" [(ngModel)]="line.price" (ngModelChange)="recalc()" class="mini-input" />
                      </td>
                      <td class="text-right font-semibold">₹{{ (line.qty * line.price).toLocaleString('en-IN') }}</td>
                      <td class="text-right">
                        <button type="button" (click)="removeLine(i)" class="del-btn">&times;</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div>

          <!-- Right: Customer & Payment -->
          <div class="shop-card summary-panel">
            <h3 class="card-title">3. Customer & Payment</h3>

            <div class="form-group">
              <label>Customer</label>
              <select [(ngModel)]="selectedCustomerId" class="shop-input">
                @for (c of customers(); track c.id) {
                  <option [value]="c.id">{{ c.name }} {{ c.phone ? '(' + c.phone + ')' : '' }}</option>
                }
              </select>
            </div>

            <div class="form-group">
              <label>Payment Mode</label>
              <div class="pay-modes">
                <button type="button" (click)="paymentMode = 'cash'" [class.pay-active]="paymentMode === 'cash'" class="pay-btn">Cash</button>
                <button type="button" (click)="paymentMode = 'upi'" [class.pay-active]="paymentMode === 'upi'" class="pay-btn">UPI / Card</button>
                <button type="button" (click)="paymentMode = 'credit'" [class.pay-active]="paymentMode === 'credit'" class="pay-btn">Credit (Due)</button>
              </div>
            </div>

            <div class="form-group">
              <label>Note (Optional)</label>
              <input type="text" [(ngModel)]="notes" placeholder="Any note for bill..." class="shop-input" />
            </div>

            <div class="bill-totals">
              <div class="total-row">
                <span>Items</span>
                <span>{{ totalItemsCount() }}</span>
              </div>
              <div class="total-row grand">
                <span>Total Amount</span>
                <span>₹{{ grandTotal().toLocaleString('en-IN') }}</span>
              </div>
            </div>

            <button
              type="button"
              (click)="saveBill(true)"
              [disabled]="saving() || lines().length === 0"
              class="btn-save-bill">
              {{ saving() ? 'Saving Bill...' : 'Save & Print Bill' }}
            </button>

            <button
              type="button"
              (click)="saveBill(false)"
              [disabled]="saving() || lines().length === 0"
              class="btn-print">
              Save Only (No Print)
            </button>
          </div>
        </div>
      } @else {
        <!-- Sales History -->
        <div class="shop-card">
          <table class="shop-table">
            <thead>
              <tr>
                <th>Bill No</th>
                <th>Date</th>
                <th>Customer</th>
                <th class="text-right">Total</th>
                <th class="text-right">Due</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (inv of invoices(); track inv.id) {
                <tr>
                  <td class="font-semibold">{{ inv.invoiceNumber }}</td>
                  <td>{{ inv.invoiceDate | date:'dd MMM yyyy' }}</td>
                  <td>{{ inv.customerName || 'Walk-in' }}</td>
                  <td class="text-right font-semibold">₹{{ (inv.totalAmount || 0).toLocaleString('en-IN') }}</td>
                  <td class="text-right" [class.text-rose]="inv.balanceAmount > 0">
                    ₹{{ (inv.balanceAmount || 0).toLocaleString('en-IN') }}
                  </td>
                  <td>
                    <span class="status-pill" [class.pill-paid]="inv.balanceAmount <= 0" [class.pill-due]="inv.balanceAmount > 0">
                      {{ inv.balanceAmount <= 0 ? 'Paid' : 'Due' }}
                    </span>
                  </td>
                  <td class="text-right">
                    <div class="row-actions">
                      <button (click)="openPrintForInvoice(inv)" class="btn-mini btn-print-mini">🖨 Print</button>
                      @if (inv.balanceAmount > 0) {
                        <button (click)="markPaid(inv)" class="btn-mini">Mark Paid</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty-cell">No sales bills found yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Bill Print Preview Modal -->
      @if (previewBill()) {
        <div class="modal-backdrop" (click)="closePreview()">
          <div class="modal-box" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <h3>Bill Preview</h3>
              <button (click)="closePreview()" class="close-btn">&times;</button>
            </div>

            <div class="receipt-preview">
              <div class="receipt-shop">{{ shopName() }}</div>
              @if (shopAddress()) {
                <div class="receipt-sub">{{ shopAddress() }}</div>
              }
              <div class="receipt-meta">
                <span><strong>Bill No:</strong> {{ previewBill()!.billNo }}</span>
                <span><strong>Date:</strong> {{ previewBill()!.date }}</span>
              </div>
              <div class="receipt-meta">
                <span><strong>Customer:</strong> {{ previewBill()!.customerName }}</span>
                <span><strong>Status:</strong> {{ previewBill()!.paymentStatus }}</span>
              </div>

              <table class="receipt-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th class="text-right">Qty</th>
                    <th class="text-right">Rate</th>
                    <th class="text-right">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of previewBill()!.items; track $index) {
                    <tr>
                      <td>{{ item.name }}</td>
                      <td class="text-right">{{ item.qty }}</td>
                      <td class="text-right">₹{{ item.price }}</td>
                      <td class="text-right">₹{{ item.total.toLocaleString('en-IN') }}</td>
                    </tr>
                  }
                </tbody>
              </table>

              <div class="receipt-totals">
                <div class="r-row grand">
                  <span>Total</span>
                  <span>₹{{ previewBill()!.totalAmount.toLocaleString('en-IN') }}</span>
                </div>
                <div class="r-row">
                  <span>Paid</span>
                  <span>₹{{ previewBill()!.paidAmount.toLocaleString('en-IN') }}</span>
                </div>
                @if (previewBill()!.balanceAmount > 0) {
                  <div class="r-row due">
                    <span>Due</span>
                    <span>₹{{ previewBill()!.balanceAmount.toLocaleString('en-IN') }}</span>
                  </div>
                }
              </div>
            </div>

            <div class="modal-foot">
              <button (click)="closePreview()" class="btn-outline-sm">Close</button>
              <button (click)="printReceipt(previewBill()!)" class="btn-print-confirm">🖨 Print Bill</button>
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

    .tab-pills { display: flex; gap: 0.5rem; background: #e2e8f0; padding: 0.3rem; border-radius: 10px; }
    .tab-btn { padding: 0.5rem 1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-active { background: #fff; color: #1d4ed8; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .billing-grid { display: grid; grid-template-columns: 1.6fr 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .billing-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.75rem; }
    .mt-4 { margin-top: 1.25rem; }
    .mb-3 { margin-bottom: 0.75rem; }

    .shop-input { width: 100%; padding: 0.6rem 0.85rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }

    .quick-products { display: grid; grid-template-columns: repeat(auto-fill, minmax(155px, 1fr)); gap: 0.6rem; }
    .product-chip { text-align: left; padding: 0.65rem 0.75rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; cursor: pointer; transition: all 0.15s; }
    .product-chip:hover { border-color: #2563eb; background: #eff6ff; }
    .chip-name { font-weight: 600; font-size: 0.85rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chip-meta { display: flex; justify-content: space-between; font-size: 0.75rem; color: #475569; margin-top: 0.25rem; }
    .chip-stock.low { color: #dc2626; font-weight: 600; }

    .empty-bill { text-align: center; padding: 2rem; color: #64748b; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1; font-size: 0.9rem; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.65rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .mini-input { width: 100%; padding: 0.35rem 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.875rem; }
    .del-btn { background: none; border: none; color: #dc2626; font-size: 1.25rem; cursor: pointer; line-height: 1; }
    .text-right { text-align: right !important; }
    .font-medium { font-weight: 500; }
    .font-semibold { font-weight: 600; }
    .text-rose { color: #dc2626; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }

    .summary-panel { display: flex; flex-direction: column; gap: 1rem; position: sticky; top: 80px; }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; }
    .form-group label { font-size: 0.85rem; font-weight: 600; color: #334155; }
    .pay-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.45rem; }
    .pay-btn { padding: 0.55rem 0.4rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; font-size: 0.8rem; color: #475569; cursor: pointer; }
    .pay-active { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }

    .bill-totals { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 0.85rem 0; display: flex; flex-direction: column; gap: 0.4rem; }
    .total-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #475569; }
    .total-row.grand { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-top: 0.25rem; }

    .btn-save-bill { width: 100%; padding: 0.85rem; border-radius: 10px; border: none; background: #16a34a; color: #fff; font-weight: 700; font-size: 1rem; cursor: pointer; }
    .btn-save-bill:hover { background: #15803d; }
    .btn-save-bill:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-print { width: 100%; padding: 0.65rem; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; color: #334155; font-weight: 600; font-size: 0.9rem; cursor: pointer; }
    .btn-print:disabled { opacity: 0.5; cursor: not-allowed; }

    .status-pill { padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .pill-paid { background: #dcfce7; color: #15803d; }
    .pill-due { background: #fee2e2; color: #b91c1c; }
    .row-actions { display: inline-flex; gap: 0.4rem; }
    .btn-mini { padding: 0.3rem 0.65rem; border-radius: 6px; border: 1px solid #bfdbfe; background: #eff6ff; color: #1d4ed8; font-weight: 600; font-size: 0.8rem; cursor: pointer; }
    .btn-print-mini { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }

    /* Receipt Preview Modal */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 440px; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.25); overflow: hidden; }
    .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 0.9rem 1.25rem; border-bottom: 1px solid #e2e8f0; }
    .modal-head h3 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
    .close-btn { background: none; border: none; font-size: 1.5rem; color: #64748b; cursor: pointer; line-height: 1; }
    .receipt-preview { padding: 1.25rem; font-size: 0.875rem; color: #0f172a; }
    .receipt-shop { text-align: center; font-size: 1.15rem; font-weight: 800; color: #0f172a; }
    .receipt-sub { text-align: center; font-size: 0.8rem; color: #64748b; margin-bottom: 0.75rem; }
    .receipt-meta { display: flex; justify-content: space-between; font-size: 0.8rem; color: #334155; margin-top: 0.35rem; }
    .receipt-table { width: 100%; border-collapse: collapse; margin: 0.9rem 0; font-size: 0.82rem; border-top: 1px dashed #cbd5e1; border-bottom: 1px dashed #cbd5e1; }
    .receipt-table th { text-align: left; padding: 0.45rem 0.25rem; color: #475569; border-bottom: 1px solid #e2e8f0; }
    .receipt-table td { padding: 0.45rem 0.25rem; }
    .receipt-totals { display: flex; flex-direction: column; gap: 0.25rem; }
    .r-row { display: flex; justify-content: space-between; font-size: 0.85rem; }
    .r-row.grand { font-size: 1.05rem; font-weight: 800; }
    .r-row.due { color: #dc2626; font-weight: 700; }
    .modal-foot { padding: 0.9rem 1.25rem; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 0.65rem; background: #f8fafc; }
    .btn-outline-sm { padding: 0.5rem 1rem; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; }
    .btn-print-confirm { padding: 0.5rem 1.15rem; border-radius: 8px; border: none; background: #2563eb; color: #fff; font-weight: 700; cursor: pointer; }
  `]
})
export class ShopSalesComponent implements OnInit {
  private api = inject(ApiService);
  private salesService = inject(SalesService);
  private dashboardService = inject(DashboardService);
  private notify = inject(NotificationService);

  activeTab = signal<'new' | 'history'>('new');
  products = signal<any[]>([]);
  customers = signal<any[]>([]);
  invoices = signal<any[]>([]);
  warehouseId = signal<string>('');
  shopName = signal<string>('Our Shop');
  shopAddress = signal<string>('');
  previewBill = signal<PrintableBill | null>(null);

  productSearch = '';
  searchSignal = signal('');
  lines = signal<BillLine[]>([]);
  selectedCustomerId = '';
  paymentMode: 'cash' | 'upi' | 'credit' = 'cash';
  notes = '';
  saving = signal(false);

  filteredProducts = computed(() => {
    const q = this.searchSignal().trim().toLowerCase();
    if (!q) return this.products();
    return this.products().filter(p =>
      (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)
    );
  });

  totalItemsCount = computed(() => this.lines().reduce((s, l) => s + Number(l.qty || 0), 0));
  grandTotal = computed(() => this.lines().reduce((s, l) => s + Number(l.qty || 0) * Number(l.price || 0), 0));

  ngOnInit(): void {
    this.loadInitialData();
    this.dashboardService.getBusinessProfile().subscribe({
      next: (res) => {
        if (res.data?.name) this.shopName.set(res.data.name);
        if (res.data?.address) this.shopAddress.set(res.data.address);
      },
      error: () => {}
    });
  }

  loadInitialData(): void {
    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.products.set(items);
      }
    });

    this.salesService.getCustomers(undefined, true, 1, 200).subscribe({
      next: (res) => {
        const list = res.data?.items || [];
        this.customers.set(list);
        if (list.length > 0 && !this.selectedCustomerId) {
          this.selectedCustomerId = list[0].id;
        }
      }
    });

    this.api.get<any[]>('warehouses').subscribe({
      next: (res) => {
        const list = res.data || [];
        const def = list.find((w: any) => w.isDefault) || list[0];
        if (def) this.warehouseId.set(def.id);
      }
    });

    this.loadInvoices();
  }

  loadInvoices(): void {
    this.salesService.getInvoices(undefined, undefined, 1, 30).subscribe({
      next: (res) => {
        if (res.data?.items) this.invoices.set(res.data.items);
      }
    });
  }

  addItem(product: any): void {
    const current = [...this.lines()];
    const existing = current.find(l => l.productId === product.id);
    if (existing) {
      existing.qty += 1;
      this.lines.set(current);
    } else {
      current.push({
        productId: product.id,
        name: product.name,
        price: Number(product.sellingPrice || 0),
        qty: 1,
        taxRate: Number(product.taxRate || 0)
      });
      this.lines.set(current);
    }
  }

  removeLine(index: number): void {
    const current = [...this.lines()];
    current.splice(index, 1);
    this.lines.set(current);
  }

  recalc(): void {
    this.lines.set([...this.lines()]);
  }

  saveBill(openPrintAfter: boolean = true): void {
    if (!this.selectedCustomerId) {
      this.notify.warning('Select Customer', 'Please add or select a customer in All Masters first.');
      return;
    }
    if (!this.warehouseId()) {
      this.notify.error('Missing Location', 'Default shop warehouse not found.');
      return;
    }
    if (this.lines().length === 0) return;

    this.saving.set(true);
    const today = new Date().toISOString().split('T')[0];
    const customer = this.customers().find(c => c.id === this.selectedCustomerId);
    const billItems = this.lines().map(l => ({
      name: l.name,
      qty: Number(l.qty),
      price: Number(l.price),
      total: Number(l.qty) * Number(l.price)
    }));
    const billTotal = this.grandTotal();
    const isPaidNow = this.paymentMode !== 'credit';

    const payload = {
      customerId: this.selectedCustomerId,
      warehouseId: this.warehouseId(),
      invoiceDate: today,
      dueDate: today,
      isInterstate: false,
      notes: this.notes || 'Shop Sale',
      items: this.lines().map(l => ({
        productId: l.productId,
        quantity: Number(l.qty),
        unitPrice: Number(l.price),
        discountPercentage: 0,
        taxRate: 0
      }))
    };

    this.salesService.createInvoice(payload).subscribe({
      next: (res) => {
        const created = res.data;
        const printable: PrintableBill = {
          billNo: created?.invoiceNumber || 'BILL',
          date: today,
          customerName: customer?.name || 'Walk-in',
          customerPhone: customer?.phone,
          paymentStatus: isPaidNow ? `Paid (${this.paymentMode.toUpperCase()})` : 'Credit (Due)',
          notes: this.notes,
          items: billItems,
          totalAmount: created?.totalAmount ?? billTotal,
          paidAmount: isPaidNow ? (created?.totalAmount ?? billTotal) : 0,
          balanceAmount: isPaidNow ? 0 : (created?.totalAmount ?? billTotal)
        };

        if (isPaidNow && created?.id && created.totalAmount > 0) {
          this.salesService.recordPayment({
            salesInvoiceId: created.id,
            amount: created.totalAmount,
            method: this.paymentMode === 'cash' ? 1 : 3,
            paymentDate: today,
            notes: `Paid via ${this.paymentMode.toUpperCase()}`
          }).subscribe({
            next: () => this.finishSave(openPrintAfter ? printable : null),
            error: () => this.finishSave(openPrintAfter ? printable : null)
          });
        } else {
          this.finishSave(openPrintAfter ? printable : null);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Bill Failed', err?.error?.message || 'Could not save bill.');
      }
    });
  }

  private finishSave(printable: PrintableBill | null): void {
    this.saving.set(false);
    this.lines.set([]);
    this.notes = '';
    this.notify.success('Bill Saved', 'Sale bill saved and stock updated.');
    if (printable) {
      this.previewBill.set(printable);
    }
    this.loadInvoices();
    this.loadInitialData();
  }

  openPrintForInvoice(inv: any): void {
    if (inv.items && inv.items.length > 0) {
      this.previewBill.set(this.mapInvoiceToPrintable(inv));
      return;
    }
    this.salesService.getInvoiceById(inv.id).subscribe({
      next: (res) => {
        const full = res.data || inv;
        this.previewBill.set(this.mapInvoiceToPrintable(full));
      },
      error: () => {
        this.previewBill.set(this.mapInvoiceToPrintable(inv));
      }
    });
  }

  private mapInvoiceToPrintable(inv: any): PrintableBill {
    return {
      billNo: inv.invoiceNumber,
      date: (inv.invoiceDate || '').slice(0, 10),
      customerName: inv.customerName || 'Walk-in',
      paymentStatus: (inv.balanceAmount || 0) <= 0 ? 'Paid' : 'Due',
      notes: inv.notes,
      items: (inv.items || []).map((it: any) => ({
        name: it.productName || 'Item',
        qty: it.quantity || 0,
        price: it.unitPrice || 0,
        total: it.totalAmount ?? (it.quantity || 0) * (it.unitPrice || 0)
      })),
      totalAmount: inv.totalAmount || 0,
      paidAmount: inv.paidAmount || 0,
      balanceAmount: inv.balanceAmount || 0
    };
  }

  closePreview(): void {
    this.previewBill.set(null);
  }

  printReceipt(bill: PrintableBill): void {
    const rowsHtml = bill.items.map(it => `
      <tr>
        <td>${this.escapeHtml(it.name)}</td>
        <td style="text-align:right">${it.qty}</td>
        <td style="text-align:right">₹${it.price}</td>
        <td style="text-align:right">₹${it.total.toLocaleString('en-IN')}</td>
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bill ${this.escapeHtml(bill.billNo)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; color: #111; max-width: 380px; }
          h2 { text-align: center; margin: 0 0 4px; font-size: 18px; }
          .sub { text-align: center; font-size: 12px; color: #555; margin-bottom: 12px; }
          .meta { display: flex; justify-content: space-between; font-size: 12px; margin: 4px 0; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12px; border-top: 1px dashed #333; border-bottom: 1px dashed #333; }
          th { text-align: left; padding: 6px 2px; border-bottom: 1px solid #ccc; }
          td { padding: 5px 2px; }
          .totals { font-size: 13px; margin-top: 8px; }
          .row { display: flex; justify-content: space-between; margin: 3px 0; }
          .grand { font-size: 15px; font-weight: bold; }
          .thanks { text-align: center; margin-top: 16px; font-size: 12px; color: #444; }
        </style>
      </head>
      <body>
        <h2>${this.escapeHtml(this.shopName())}</h2>
        ${this.shopAddress() ? `<div class="sub">${this.escapeHtml(this.shopAddress())}</div>` : ''}
        <div class="meta"><span><b>Bill No:</b> ${this.escapeHtml(bill.billNo)}</span><span><b>Date:</b> ${this.escapeHtml(bill.date)}</span></div>
        <div class="meta"><span><b>Customer:</b> ${this.escapeHtml(bill.customerName)}</span><span><b>Status:</b> ${this.escapeHtml(bill.paymentStatus)}</span></div>
        <table>
          <thead>
            <tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Rate</th><th style="text-align:right">Amt</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="totals">
          <div class="row grand"><span>Total Amount</span><span>₹${bill.totalAmount.toLocaleString('en-IN')}</span></div>
          <div class="row"><span>Paid</span><span>₹${bill.paidAmount.toLocaleString('en-IN')}</span></div>
          ${bill.balanceAmount > 0 ? `<div class="row"><span>Due Balance</span><span>₹${bill.balanceAmount.toLocaleString('en-IN')}</span></div>` : ''}
        </div>
        <div class="thanks">Thank you for shopping with us!</div>
      </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }, 200);
    } else {
      document.body.removeChild(iframe);
      this.notify.error('Print Error', 'Could not open print preview.');
    }
  }

  private escapeHtml(str: string): string {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  markPaid(inv: any): void {
    const today = new Date().toISOString().split('T')[0];
    this.salesService.recordPayment({
      salesInvoiceId: inv.id,
      amount: inv.balanceAmount,
      method: 1,
      paymentDate: today,
      notes: 'Paid in Shop'
    }).subscribe({
      next: () => {
        this.notify.success('Payment Recorded', `Bill ${inv.invoiceNumber} marked as Paid.`);
        this.loadInvoices();
      },
      error: (err) => this.notify.error('Failed', err?.error?.message || 'Could not record payment.')
    });
  }
}
