import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { SalesService } from '../../core/services/sales.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { NotificationService } from '../../core/services/notification.service';

interface ReturnRecord {
  id: string;
  returnNo: string;
  date: string;
  billNo: string;
  customerName: string;
  type: 'exchange' | 'refund';
  returnedProductName: string;
  returnedQty: number;
  returnedAmount: number;
  condition: 'good' | 'damaged';
  reason: string;
  replacementProductName?: string;
  replacementQty?: number;
  replacementAmount?: number;
  netDifference: number; // +ve = customer pays, -ve = shop refunds
  notes?: string;
}

@Component({
  selector: 'app-shop-returns',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Return &amp; Exchange</h1>
          <p class="shop-subtitle">Handle cloth returns or size/colour replacements and update stock automatically.</p>
        </div>
        <div class="tab-pills">
          <button (click)="activeTab.set('new')" [class.tab-active]="activeTab() === 'new'" class="tab-btn">
            + New Return / Exchange
          </button>
          <button (click)="activeTab.set('history')" [class.tab-active]="activeTab() === 'history'" class="tab-btn">
            History ({{ history().length }})
          </button>
        </div>
      </div>

      @if (activeTab() === 'new') {
        <div class="return-grid">
          <!-- Left: Returned & Replacement Details -->
          <div class="shop-card">
            <h3 class="card-title">1. Select Old Bill (Optional)</h3>
            <select [(ngModel)]="selectedInvoiceId" (ngModelChange)="onSelectInvoice($event)" class="shop-input mb-3">
              <option value="">-- Without Bill / Direct Return --</option>
              @for (inv of invoices(); track inv.id) {
                <option [value]="inv.id">
                  {{ inv.invoiceNumber }} — {{ inv.customerName || 'Walk-in' }} (₹{{ inv.totalAmount }})
                </option>
              }
            </select>

            @if (billReturnWarning()) {
              <div class="warn-banner">{{ billReturnWarning() }}</div>
            }

            <h3 class="card-title">2. Returned Cloth / Item</h3>
            <div class="form-row-2">
              <div class="form-group">
                <label>Returned Product *</label>
                <select [(ngModel)]="returnProductId" (ngModelChange)="onReturnProductChange($event)" class="shop-input">
                  <option value="">-- Select Product --</option>
                  @for (p of products(); track p.id) {
                    <option [value]="p.id">{{ p.name }} (₹{{ p.sellingPrice }})</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Customer Name</label>
                <input type="text" [(ngModel)]="customerName" placeholder="Walk-in / Customer Name" class="shop-input" />
              </div>
            </div>

            <div class="form-row-3">
              <div class="form-group">
                <label>Return Qty *</label>
                <input type="number" min="1" [(ngModel)]="returnQty" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Return Rate (₹)</label>
                <input type="number" min="0" [(ngModel)]="returnRate" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Reason</label>
                <select [(ngModel)]="reason" class="shop-input">
                  <option value="Size Issue">Size Issue</option>
                  <option value="Colour Change">Colour Change</option>
                  <option value="Defective / Damaged">Defective / Damaged</option>
                  <option value="Customer Changed Mind">Customer Changed Mind</option>
                </select>
              </div>
            </div>

            <div class="form-group mt-2">
              <label>Item Condition (Stock Action)</label>
              <div class="toggle-pair">
                <button type="button" (click)="condition = 'good'" [class.active-good]="condition === 'good'" class="pair-btn">
                  ✓ Good Condition (+ Add Back to Stock)
                </button>
                <button type="button" (click)="condition = 'damaged'" [class.active-bad]="condition === 'damaged'" class="pair-btn">
                  ⚠ Damaged (Do Not Add to Stock)
                </button>
              </div>
            </div>

            <h3 class="card-title mt-4">3. Exchange or Refund?</h3>
            <div class="toggle-pair mb-3">
              <button type="button" (click)="actionType = 'exchange'" [class.active-good]="actionType === 'exchange'" class="pair-btn">
                🔄 Exchange / Replace with New Item
              </button>
              <button type="button" (click)="actionType = 'refund'" [class.active-good]="actionType === 'refund'" class="pair-btn">
                💵 Refund Only (No New Item)
              </button>
            </div>

            @if (actionType === 'exchange') {
              <div class="exchange-box">
                <div class="form-row-3">
                  <div class="form-group" style="grid-column: span 2;">
                    <label>New Replacement Product *</label>
                    <select [(ngModel)]="replaceProductId" (ngModelChange)="onReplaceProductChange($event)" class="shop-input">
                      <option value="">-- Select New Product --</option>
                      @for (p of products(); track p.id) {
                        <option [value]="p.id">{{ p.name }} (₹{{ p.sellingPrice }} | Stock: {{ p.totalStockQuantity || 0 }})</option>
                      }
                    </select>
                  </div>
                  <div class="form-group">
                    <label>New Qty</label>
                    <input type="number" min="1" [(ngModel)]="replaceQty" class="shop-input" />
                  </div>
                </div>
                <div class="form-row-2 mt-2">
                  <div class="form-group">
                    <label>New Item Rate (₹)</label>
                    <input type="number" min="0" [(ngModel)]="replaceRate" class="shop-input" />
                  </div>
                  <div class="form-group">
                    <label>Note (Optional)</label>
                    <input type="text" [(ngModel)]="notes" placeholder="e.g. Changed M to L" class="shop-input" />
                  </div>
                </div>
              </div>
            } @else {
              <div class="form-group">
                <label>Refund Note (Optional)</label>
                <input type="text" [(ngModel)]="notes" placeholder="e.g. Cash refunded" class="shop-input" />
              </div>
            }
          </div>

          <!-- Right: Summary & Save -->
          <div class="shop-card summary-panel">
            <h3 class="card-title">Return / Exchange Summary</h3>

            <div class="sum-rows">
              <div class="sum-row">
                <span>Returned Value</span>
                <span>₹{{ (returnQty * returnRate).toLocaleString('en-IN') }}</span>
              </div>
              @if (actionType === 'exchange') {
                <div class="sum-row">
                  <span>New Item Value</span>
                  <span>₹{{ (replaceQty * replaceRate).toLocaleString('en-IN') }}</span>
                </div>
              }
              <div class="sum-row grand" [class.pay-text]="netDifference() > 0" [class.ref-text]="netDifference() < 0">
                <span>
                  {{ netDifference() > 0 ? 'Customer Pays Extra' : (netDifference() < 0 ? 'Refund to Customer' : 'Even Exchange') }}
                </span>
                <span>₹{{ Math.abs(netDifference()).toLocaleString('en-IN') }}</span>
              </div>
            </div>

            <div class="stock-info">
              @if (condition === 'good') {
                <div>• Returned item: <strong>+{{ returnQty }}</strong> added to stock</div>
              } @else {
                <div>• Returned item: <strong>Damaged</strong> (not added to stock)</div>
              }
              @if (actionType === 'exchange' && replaceProductId) {
                <div>• Replacement item: <strong>-{{ replaceQty }}</strong> deducted from stock</div>
              }
            </div>

            <button
              type="button"
              (click)="saveReturn(true)"
              [disabled]="saving()"
              class="btn-save">
              {{ saving() ? 'Saving...' : 'Save & Print A4 Slip' }}
            </button>

            <button
              type="button"
              (click)="saveReturn(false)"
              [disabled]="saving()"
              class="btn-outline">
              Save Only
            </button>
          </div>
        </div>
      } @else {
        <!-- History Tab -->
        <div class="shop-card">
          <div class="table-wrap">
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Return No</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Returned Item</th>
                  <th>Replacement</th>
                  <th>Condition</th>
                  <th class="text-right">Net Amount</th>
                  <th class="text-right">Slip</th>
                </tr>
              </thead>
              <tbody>
                @for (r of history(); track r.id) {
                  <tr>
                    <td class="font-semibold">{{ r.returnNo }}</td>
                    <td>{{ r.date }}</td>
                    <td>{{ r.customerName }}</td>
                    <td>{{ r.returnedProductName }} ({{ r.returnedQty }})</td>
                    <td>{{ r.replacementProductName ? r.replacementProductName + ' (' + r.replacementQty + ')' : 'Refund Only' }}</td>
                    <td>
                      <span class="pill" [class.pill-good]="r.condition === 'good'" [class.pill-bad]="r.condition === 'damaged'">
                        {{ r.condition === 'good' ? 'Restocked' : 'Damaged' }}
                      </span>
                    </td>
                    <td class="text-right font-semibold">
                      {{ r.netDifference > 0 ? '+₹' + r.netDifference.toLocaleString('en-IN') : (r.netDifference < 0 ? '-₹' + Math.abs(r.netDifference).toLocaleString('en-IN') : '₹0') }}
                    </td>
                    <td class="text-right">
                      <button (click)="printSlip(r)" class="btn-mini">🖨 Print</button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="8" class="empty-cell">No returns or exchanges recorded yet.</td></tr>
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

    .tab-pills { display: flex; gap: 0.5rem; background: #e2e8f0; padding: 0.3rem; border-radius: 10px; }
    .tab-btn { padding: 0.5rem 1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-active { background: #fff; color: #1d4ed8; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .return-grid { display: grid; grid-template-columns: 1.65fr 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .return-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.7rem; }
    .mb-3 { margin-bottom: 0.85rem; }
    .mt-2 { margin-top: 0.65rem; }
    .mt-4 { margin-top: 1.25rem; }

    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem; }
    .form-row-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem; }
    @media (max-width: 640px) { .form-row-2, .form-row-3 { grid-template-columns: 1fr; } }
    .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
    .form-group label { font-size: 0.82rem; font-weight: 600; color: #334155; }
    .shop-input { width: 100%; padding: 0.58rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }

    .toggle-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .warn-banner { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.84rem; font-weight: 600; margin-bottom: 0.85rem; }
    .pair-btn { padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 600; font-size: 0.82rem; color: #475569; cursor: pointer; }
    .active-good { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }
    .active-bad { background: #fef2f2; border-color: #dc2626; color: #b91c1c; }
    .exchange-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.9rem; }

    .summary-panel { display: flex; flex-direction: column; gap: 1rem; position: sticky; top: 80px; }
    .sum-rows { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 0.85rem 0; display: flex; flex-direction: column; gap: 0.45rem; }
    .sum-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #475569; }
    .sum-row.grand { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin-top: 0.25rem; }
    .pay-text { color: #16a34a !important; }
    .ref-text { color: #dc2626 !important; }
    .stock-info { font-size: 0.82rem; color: #475569; background: #f8fafc; padding: 0.75rem; border-radius: 8px; display: flex; flex-direction: column; gap: 0.25rem; }

    .btn-save { width: 100%; padding: 0.85rem; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 700; font-size: 0.95rem; cursor: pointer; }
    .btn-save:hover { background: #1d4ed8; }
    .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-outline { width: 100%; padding: 0.65rem; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; color: #334155; font-weight: 600; cursor: pointer; }

    .table-wrap { overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.65rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }
    .pill { padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .pill-good { background: #dcfce7; color: #15803d; }
    .pill-bad { background: #fee2e2; color: #b91c1c; }
    .btn-mini { padding: 0.3rem 0.65rem; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 600; font-size: 0.8rem; cursor: pointer; }
  `]
})
export class ShopReturnsComponent implements OnInit {
  private readonly STORAGE_KEY = 'shop_returns_history';
  protected readonly Math = Math;

  private api = inject(ApiService);
  private salesService = inject(SalesService);
  private dashboardService = inject(DashboardService);
  private notify = inject(NotificationService);
  private route = inject(ActivatedRoute);

  activeTab = signal<'new' | 'history'>('new');
  shopName = signal('Our Shop');
  shopAddress = signal('');
  products = signal<any[]>([]);
  invoices = signal<any[]>([]);
  warehouseId = signal<string>('');
  history = signal<ReturnRecord[]>(this.loadHistory());
  selectedInvoiceDetail = signal<any | null>(null);
  saving = signal(false);

  selectedInvoiceId = '';
  customerName = 'Walk-in';
  returnProductId = '';
  returnQty = 1;
  returnRate = 0;
  reason = 'Size Issue';
  condition: 'good' | 'damaged' = 'good';
  actionType: 'exchange' | 'refund' = 'exchange';
  replaceProductId = '';
  replaceQty = 1;
  replaceRate = 0;
  notes = '';

  ngOnInit(): void {
    this.dashboardService.getBusinessProfile().subscribe({
      next: (res) => {
        if (res.data?.name) this.shopName.set(res.data.name);
        if (res.data?.address) this.shopAddress.set(res.data.address);
      },
      error: () => {}
    });

    this.api.get<any>('products', { pageSize: 500 }).subscribe({
      next: (res) => {
        const items = res.data?.items || res.data || [];
        if (Array.isArray(items)) this.products.set(items);
      }
    });

    this.api.get<any[]>('warehouses').subscribe({
      next: (res) => {
        const list = res.data || [];
        const def = list.find((w: any) => w.isDefault) || list[0];
        if (def) this.warehouseId.set(def.id);
      }
    });

    this.salesService.getInvoices(undefined, undefined, 1, 100).subscribe({
      next: (res) => {
        const items = res.data?.items || [];
        this.invoices.set(items);
        const billId = this.route.snapshot.queryParamMap.get('billId');
        if (billId) {
          this.selectedInvoiceId = billId;
          this.onSelectInvoice(billId);
        }
      }
    });
  }

  private loadHistory(): ReturnRecord[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  onSelectInvoice(invoiceId: string): void {
    if (!invoiceId) {
      this.selectedInvoiceDetail.set(null);
      this.customerName = 'Walk-in';
      return;
    }
    this.salesService.getInvoiceById(invoiceId).subscribe({
      next: (res) => {
        const inv = res.data;
        if (inv) {
          this.selectedInvoiceDetail.set(inv);
          this.customerName = inv.customerName || 'Walk-in';
          if (inv.items && inv.items.length > 0) {
            const first = inv.items[0];
            this.returnProductId = first.productId;
            const billed = Number(first.quantity || 1);
            const already = this.getAlreadyReturnedQty(inv.invoiceNumber, first.productName);
            this.returnQty = Math.max(1, billed - already);
            this.returnRate = first.unitPrice || 0;
          }
        }
      }
    });
  }

  getAlreadyReturnedQty(billNo: string, productName?: string): number {
    if (!billNo || !productName) return 0;
    return this.history()
      .filter(r => r.billNo === billNo && r.returnedProductName === productName)
      .reduce((sum, r) => sum + Number(r.returnedQty || 0), 0);
  }

  billReturnWarning(): string {
    const inv = this.selectedInvoiceDetail();
    const retProd = this.products().find(p => p.id === this.returnProductId);
    if (!inv || !retProd) return '';
    const billedItem = (inv.items || []).find((it: any) => it.productId === retProd.id);
    if (!billedItem) return `Note: "${retProd.name}" was not in bill ${inv.invoiceNumber}.`;
    const billedQty = Number(billedItem.quantity || 0);
    const already = this.getAlreadyReturnedQty(inv.invoiceNumber, billedItem.productName || retProd.name);
    if (already >= billedQty) {
      return `⚠ Already Returned: All ${billedQty} qty of "${retProd.name}" from ${inv.invoiceNumber} has already been returned/refunded.`;
    }
    if (already > 0) {
      return `Note: ${already} of ${billedQty} qty already returned from ${inv.invoiceNumber}. Remaining returnable: ${billedQty - already}.`;
    }
    return '';
  }

  onReturnProductChange(id: string): void {
    const p = this.products().find(x => x.id === id);
    if (p) this.returnRate = Number(p.sellingPrice || 0);
  }

  onReplaceProductChange(id: string): void {
    const p = this.products().find(x => x.id === id);
    if (p) this.replaceRate = Number(p.sellingPrice || 0);
  }

  netDifference(): number {
    const retVal = Number(this.returnQty || 0) * Number(this.returnRate || 0);
    if (this.actionType === 'refund') return -retVal;
    const repVal = Number(this.replaceQty || 0) * Number(this.replaceRate || 0);
    return repVal - retVal;
  }

  saveReturn(printAfter: boolean): void {
    const retProd = this.products().find(p => p.id === this.returnProductId);
    if (!retProd || this.returnQty <= 0) {
      this.notify.warning('Select Product', 'Please select the returned product and quantity.');
      return;
    }

    const repProd = this.actionType === 'exchange'
      ? this.products().find(p => p.id === this.replaceProductId)
      : null;

    if (this.actionType === 'exchange' && !repProd) {
      this.notify.warning('Select Replacement', 'Please select the new replacement product.');
      return;
    }

    if (!this.warehouseId()) {
      this.notify.error('Missing Location', 'Default shop warehouse not found.');
      return;
    }

    const invDetail = this.selectedInvoiceDetail();
    if (invDetail) {
      const billedItem = (invDetail.items || []).find((it: any) => it.productId === retProd.id);
      if (!billedItem) {
        this.notify.error('Invalid Item', `"${retProd.name}" is not in bill ${invDetail.invoiceNumber}.`);
        return;
      }
      const billedQty = Number(billedItem.quantity || 0);
      const already = this.getAlreadyReturnedQty(invDetail.invoiceNumber, billedItem.productName || retProd.name);
      if (already + Number(this.returnQty) > billedQty) {
        this.notify.error(
          'Already Returned',
          `Cannot return ${this.returnQty}. ${already} of ${billedQty} already returned/refunded on ${invDetail.invoiceNumber}.`
        );
        return;
      }
    }

    this.saving.set(true);
    const inv = this.invoices().find(i => i.id === this.selectedInvoiceId);

    const inward$ = this.condition === 'good'
      ? this.api.post('inventory/adjust-stock', {
          productId: retProd.id,
          warehouseId: this.warehouseId(),
          type: 1, // Inward
          quantity: Number(this.returnQty),
          reason: `Return (${this.reason})${inv ? ' - ' + inv.invoiceNumber : ''}`
        })
      : of(null);

    const outward$ = this.actionType === 'exchange' && repProd
      ? this.api.post('inventory/adjust-stock', {
          productId: repProd.id,
          warehouseId: this.warehouseId(),
          type: 2, // Outward
          quantity: Number(this.replaceQty),
          reason: `Exchange Replacement${inv ? ' - ' + inv.invoiceNumber : ''}`
        })
      : of(null);

    forkJoin([inward$, outward$]).subscribe({
      next: () => {
        const record: ReturnRecord = {
          id: Date.now().toString(),
          returnNo: `RET-${Date.now().toString().slice(-5)}`,
          date: new Date().toLocaleDateString('en-CA'),
          billNo: inv?.invoiceNumber || 'Direct',
          customerName: this.customerName || 'Walk-in',
          type: this.actionType,
          returnedProductName: retProd.name,
          returnedQty: Number(this.returnQty),
          returnedAmount: Number(this.returnQty) * Number(this.returnRate),
          condition: this.condition,
          reason: this.reason,
          replacementProductName: repProd?.name,
          replacementQty: repProd ? Number(this.replaceQty) : undefined,
          replacementAmount: repProd ? Number(this.replaceQty) * Number(this.replaceRate) : undefined,
          netDifference: this.netDifference(),
          notes: this.notes
        };

        const updated = [record, ...this.history()];
        this.history.set(updated);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));

        this.saving.set(false);
        this.notify.success('Saved', 'Return / Exchange recorded and stock updated.');

        if (printAfter) {
          this.printSlip(record);
        }

        this.returnProductId = '';
        this.replaceProductId = '';
        this.notes = '';
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Failed', err?.error?.message || 'Could not update stock.');
      }
    });
  }

  printSlip(r: ReturnRecord): void {
    const diffLabel = r.netDifference > 0
      ? 'Customer Paid Extra'
      : (r.netDifference < 0 ? 'Refunded to Customer' : 'Even Exchange');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Return Slip ${r.returnNo}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 20px; }
          .box { border: 1px solid #cbd5e1; padding: 24px; border-radius: 6px; }
          .head { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
          .shop { font-size: 20px; font-weight: 800; }
          .title { font-size: 18px; font-weight: 800; color: #1d4ed8; }
          .meta { display: flex; justify-content: space-between; background: #f8fafc; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 16px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 13px; }
          th, td { border: 1px solid #cbd5e1; padding: 9px; text-align: left; }
          th { background: #f1f5f9; }
          .total { text-align: right; font-size: 16px; font-weight: 800; margin-top: 10px; }
          .foot { display: flex; justify-content: space-between; margin-top: 48px; font-size: 12px; color: #475569; }
          .sig { border-top: 1px solid #0f172a; width: 170px; text-align: center; padding-top: 6px; color: #0f172a; font-weight: 600; }
        </style>
      </head>
      <body>
        <div class="box">
          <div class="head">
            <div>
              <div class="shop">${this.shopName()}</div>
              ${this.shopAddress() ? `<div style="font-size:12px;color:#475569">${this.shopAddress()}</div>` : ''}
            </div>
            <div class="title">${r.type === 'exchange' ? 'EXCHANGE SLIP' : 'RETURN SLIP'}</div>
          </div>
          <div class="meta">
            <div><b>Customer:</b> ${r.customerName}<br><b>Old Bill:</b> ${r.billNo}</div>
            <div style="text-align:right"><b>Slip No:</b> ${r.returnNo}<br><b>Date:</b> ${r.date}</div>
          </div>
          <table>
            <thead><tr><th>Action</th><th>Item</th><th>Qty</th><th>Reason</th><th style="text-align:right">Amount</th></tr></thead>
            <tbody>
              <tr>
                <td>Returned (${r.condition === 'good' ? 'Good' : 'Damaged'})</td>
                <td>${r.returnedProductName}</td>
                <td>${r.returnedQty}</td>
                <td>${r.reason}</td>
                <td style="text-align:right">₹${r.returnedAmount.toLocaleString('en-IN')}</td>
              </tr>
              ${r.replacementProductName ? `
                <tr>
                  <td>New Replacement</td>
                  <td>${r.replacementProductName}</td>
                  <td>${r.replacementQty}</td>
                  <td>Exchange</td>
                  <td style="text-align:right">₹${(r.replacementAmount || 0).toLocaleString('en-IN')}</td>
                </tr>
              ` : ''}
            </tbody>
          </table>
          <div class="total">${diffLabel}: ₹${Math.abs(r.netDifference).toLocaleString('en-IN')}</div>
          <div class="foot">
            <div>Thank you for shopping with us!</div>
            <div class="sig">Authorized Signature</div>
          </div>
        </div>
      </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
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
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }, 200);
    }
  }
}
