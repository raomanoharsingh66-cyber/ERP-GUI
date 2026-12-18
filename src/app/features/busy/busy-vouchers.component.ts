import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BusyAccountingService } from '../../core/services/busy-accounting.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-busy-vouchers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Vouchers (All 14 Types)</h1>
          <p class="shop-subtitle">Post Sales, Purchase, Returns, Payment, Receipt, Contra, Journal, Notes &amp; Stock Vouchers.</p>
        </div>
        <div class="tab-pills">
          <button (click)="tab.set('new')" [class.tab-active]="tab() === 'new'" class="tab-btn">+ New Voucher</button>
          <button (click)="tab.set('register')" [class.tab-active]="tab() === 'register'" class="tab-btn">Voucher Register ({{ vouchers().length }})</button>
        </div>
      </div>

      @if (tab() === 'new') {
        <div class="shop-card">
          <!-- Voucher Header -->
          <div class="row-4">
            <div class="fg">
              <label>Voucher Type *</label>
              <select [(ngModel)]="voucherTypeId" (ngModelChange)="onTypeChange()" class="inp">
                <option [value]="1">1. Sales Voucher</option>
                <option [value]="2">2. Purchase Voucher</option>
                <option [value]="3">3. Sales Return</option>
                <option [value]="4">4. Purchase Return</option>
                <option [value]="5">5. Payment Voucher</option>
                <option [value]="6">6. Receipt Voucher</option>
                <option [value]="7">7. Contra Voucher</option>
                <option [value]="8">8. Journal Voucher</option>
                <option [value]="9">9. Debit Note</option>
                <option [value]="10">10. Credit Note</option>
                <option [value]="11">11. Stock Journal</option>
                <option [value]="12">12. Material Issue</option>
                <option [value]="13">13. Material Receipt</option>
                <option [value]="14">14. Stock Transfer</option>
              </select>
            </div>
            <div class="fg">
              <label>Voucher Date *</label>
              <input type="date" [(ngModel)]="voucherDate" class="inp" />
            </div>
            @if (isItemVoucher()) {
              <div class="fg">
                <label>Party Ledger *</label>
                <select [(ngModel)]="partyLedgerId" class="inp">
                  <option value="">-- Select Party --</option>
                  @for (l of ledgers(); track l.ledgerId) {
                    <option [value]="l.ledgerId">{{ l.ledgerName }} ({{ l.groupName }})</option>
                  }
                </select>
              </div>
              <div class="fg">
                <label>GST Type</label>
                <div class="chk-grp">
                  <label><input type="checkbox" [(ngModel)]="isInterState" /> Inter-State (IGST)</label>
                  <label><input type="checkbox" [(ngModel)]="isTaxInclusive" /> Tax Inclusive</label>
                </div>
              </div>
            }
          </div>

          <!-- Item Grid for Item Vouchers -->
          @if (isItemVoucher()) {
            <div class="section-h">Item Details</div>
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th style="width:95px;">Qty</th>
                  <th style="width:115px;">Rate (₹)</th>
                  <th style="width:90px;">Disc %</th>
                  <th class="text-right">GST %</th>
                  <th class="text-right">Line Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (row of itemRows; track $index) {
                  <tr>
                    <td>
                      <select [(ngModel)]="row.itemId" (ngModelChange)="onPickItem(row, $event)" class="inp">
                        <option value="">-- Choose Item --</option>
                        @for (it of items(); track it.itemId) {
                          <option [value]="it.itemId">{{ it.itemName }} (Stk: {{ it.currentStock }})</option>
                        }
                      </select>
                    </td>
                    <td><input type="number" min="0.01" [(ngModel)]="row.quantity" class="inp" /></td>
                    <td><input type="number" min="0" [(ngModel)]="row.rate" class="inp" /></td>
                    <td><input type="number" min="0" max="100" [(ngModel)]="row.discountPercent" class="inp" /></td>
                    <td class="text-right">{{ row.gstRate }}%</td>
                    <td class="text-right font-semibold">₹{{ calcLineTotal(row).toFixed(2) }}</td>
                    <td class="text-right"><button (click)="removeItemRow($index)" class="btn-x">&times;</button></td>
                  </tr>
                }
              </tbody>
            </table>
            <button (click)="addItemRow()" class="btn-add">+ Add Item Row</button>
          } @else {
            <!-- Double-Entry Ledger Lines for Payment / Receipt / Contra / Journal / Notes -->
            <div class="section-h">Double-Entry Ledger Lines (Total Debit MUST equal Total Credit)</div>
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Ledger Account</th>
                  <th style="width:140px;">Debit (₹)</th>
                  <th style="width:140px;">Credit (₹)</th>
                  <th>Narration</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (l of ledgerRows; track $index) {
                  <tr>
                    <td>
                      <select [(ngModel)]="l.ledgerId" class="inp">
                        <option value="">-- Select Ledger --</option>
                        @for (acc of ledgers(); track acc.ledgerId) {
                          <option [value]="acc.ledgerId">{{ acc.ledgerName }} ({{ acc.groupName }})</option>
                        }
                      </select>
                    </td>
                    <td><input type="number" min="0" [(ngModel)]="l.debitAmount" class="inp" /></td>
                    <td><input type="number" min="0" [(ngModel)]="l.creditAmount" class="inp" /></td>
                    <td><input type="text" [(ngModel)]="l.lineNarration" class="inp" /></td>
                    <td class="text-right"><button (click)="removeLedgerRow($index)" class="btn-x">&times;</button></td>
                  </tr>
                }
              </tbody>
            </table>
            <div class="dr-cr-bar">
              <button (click)="addLedgerRow()" class="btn-add">+ Add Ledger Row</button>
              <div class="totals-badge" [class.unbalanced]="totalDebit() !== totalCredit()">
                Total Dr: ₹{{ totalDebit().toFixed(2) }} | Total Cr: ₹{{ totalCredit().toFixed(2) }}
                {{ totalDebit() === totalCredit() ? '✓ Balanced' : '⚠ Unbalanced' }}
              </div>
            </div>
          }

          <div class="foot-row">
            <input type="text" [(ngModel)]="narration" placeholder="Voucher Narration / Note..." class="inp" style="flex:1;" />
            <button (click)="postVoucher()" [disabled]="saving()" class="btn-teal">
              {{ saving() ? 'Posting...' : 'Post Voucher' }}
            </button>
          </div>
        </div>
      } @else {
        <!-- Voucher Register -->
        <div class="shop-card">
          <div class="table-wrap">
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Voucher No</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Party</th>
                  <th class="text-right">Taxable</th>
                  <th class="text-right">GST</th>
                  <th class="text-right">Grand Total</th>
                  <th>Status</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (v of vouchers(); track v.voucherId) {
                  <tr>
                    <td class="font-semibold">{{ v.voucherNo }}</td>
                    <td>{{ v.voucherDate | date:'dd MMM yyyy' }}</td>
                    <td>{{ v.typeName }}</td>
                    <td>{{ v.partyName || '-' }}</td>
                    <td class="text-right">₹{{ (v.taxableAmount || 0).toLocaleString('en-IN') }}</td>
                    <td class="text-right">₹{{ ((v.cgstAmount || 0) + (v.sgstAmount || 0) + (v.igstAmount || 0)).toLocaleString('en-IN') }}</td>
                    <td class="text-right font-semibold">₹{{ (v.grandTotal || 0).toLocaleString('en-IN') }}</td>
                    <td>
                      <span class="pill" [class.pill-ok]="v.status === 'Posted'" [class.pill-can]="v.status !== 'Posted'">{{ v.status }}</span>
                    </td>
                    <td class="text-right">
                      @if (v.status === 'Posted') {
                        <button (click)="cancelVoucher(v)" class="btn-can">Cancel</button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="9" class="empty-cell">No vouchers posted yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .tab-pills { display: flex; gap: 0.5rem; background: #e2e8f0; padding: 0.3rem; border-radius: 10px; }
    .tab-btn { padding: 0.5rem 1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-active { background: #fff; color: #0f766e; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; }
    .row-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; }
    .fg { display: flex; flex-direction: column; gap: 0.25rem; }
    .fg label { font-size: 0.8rem; font-weight: 600; color: #334155; }
    .inp { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .chk-grp { display: flex; gap: 0.85rem; align-items: center; padding-top: 0.45rem; font-size: 0.84rem; font-weight: 600; }
    .section-h { font-size: 0.95rem; font-weight: 700; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 0.85rem; }

    .table-wrap { overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.55rem 0.5rem; border-bottom: 1px solid #f1f5f9; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .btn-x { background: none; border: none; color: #dc2626; font-size: 1.25rem; cursor: pointer; }
    .btn-add { align-self: flex-start; background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; padding: 0.45rem 0.9rem; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.84rem; }
    .dr-cr-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; }
    .totals-badge { font-weight: 700; font-size: 0.9rem; color: #15803d; background: #dcfce7; padding: 0.45rem 0.9rem; border-radius: 8px; }
    .totals-badge.unbalanced { color: #b91c1c; background: #fee2e2; }
    .foot-row { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; border-top: 1px solid #e2e8f0; padding-top: 0.9rem; }
    .btn-teal { background: #0f766e; color: #fff; padding: 0.68rem 1.35rem; border-radius: 9px; font-weight: 700; border: none; cursor: pointer; }
    .btn-teal:disabled { opacity: 0.6; cursor: not-allowed; }
    .pill { padding: 0.2rem 0.55rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .pill-ok { background: #dcfce7; color: #15803d; }
    .pill-can { background: #fee2e2; color: #b91c1c; }
    .btn-can { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 0.28rem 0.6rem; border-radius: 6px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }
  `]
})
export class BusyVouchersComponent implements OnInit {
  private busy = inject(BusyAccountingService);
  private notify = inject(NotificationService);

  tab = signal<'new' | 'register'>('new');
  ledgers = signal<any[]>([]);
  items = signal<any[]>([]);
  vouchers = signal<any[]>([]);
  saving = signal(false);

  voucherTypeId = 1;
  voucherDate = new Date().toLocaleDateString('en-CA');
  partyLedgerId = '';
  isInterState = false;
  isTaxInclusive = false;
  narration = '';

  itemRows: any[] = [{ itemId: '', quantity: 1, rate: 0, discountPercent: 0, gstRate: 0 }];
  ledgerRows: any[] = [
    { ledgerId: '', debitAmount: 0, creditAmount: 0, lineNarration: '' },
    { ledgerId: '', debitAmount: 0, creditAmount: 0, lineNarration: '' }
  ];

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    const cId = this.busy.activeCompanyId();
    const fyId = this.busy.activeFyId();
    if (!cId || !fyId) return;

    this.busy.getLedgers(cId, fyId).subscribe(res => this.ledgers.set(res.data || []));
    this.busy.getItems(cId, fyId).subscribe(res => this.items.set(res.data || []));
    this.busy.getVouchers(cId, fyId).subscribe(res => this.vouchers.set(res.data || []));
  }

  isItemVoucher(): boolean {
    const t = Number(this.voucherTypeId);
    return t === 1 || t === 2 || t === 3 || t === 4 || t >= 11;
  }

  onTypeChange(): void {
    this.voucherTypeId = Number(this.voucherTypeId);
  }

  onPickItem(row: any, itemId: string): void {
    const it = this.items().find(x => x.itemId === itemId);
    if (it) {
      row.rate = Number(this.voucherTypeId) === 2 ? it.purchasePrice : it.salePrice;
      row.gstRate = it.gstRate || 0;
    }
  }

  calcLineTotal(row: any): number {
    const gross = Number(row.quantity || 0) * Number(row.rate || 0);
    const net = gross - (gross * Number(row.discountPercent || 0)) / 100;
    if (this.isTaxInclusive || Number(this.voucherTypeId) >= 11) return net;
    return net + (net * Number(row.gstRate || 0)) / 100;
  }

  addItemRow(): void {
    this.itemRows.push({ itemId: '', quantity: 1, rate: 0, discountPercent: 0, gstRate: 0 });
  }

  removeItemRow(i: number): void {
    if (this.itemRows.length > 1) this.itemRows.splice(i, 1);
  }

  addLedgerRow(): void {
    this.ledgerRows.push({ ledgerId: '', debitAmount: 0, creditAmount: 0, lineNarration: '' });
  }

  removeLedgerRow(i: number): void {
    if (this.ledgerRows.length > 2) this.ledgerRows.splice(i, 1);
  }

  totalDebit(): number {
    return this.ledgerRows.reduce((s, r) => s + Number(r.debitAmount || 0), 0);
  }

  totalCredit(): number {
    return this.ledgerRows.reduce((s, r) => s + Number(r.creditAmount || 0), 0);
  }

  postVoucher(): void {
    const cId = this.busy.activeCompanyId();
    const fyId = this.busy.activeFyId();
    if (!cId || !fyId) {
      this.notify.warning('Select Company', 'Select or create a company on BUSY Dashboard first.');
      return;
    }

    const payload: any = {
      companyId: cId,
      financialYearId: fyId,
      voucherTypeId: Number(this.voucherTypeId),
      voucherDate: this.voucherDate,
      partyLedgerId: this.partyLedgerId || null,
      isInterState: this.isInterState,
      isTaxInclusive: this.isTaxInclusive,
      narration: this.narration,
      items: this.isItemVoucher() ? this.itemRows.filter(r => r.itemId) : [],
      ledgerLines: !this.isItemVoucher() ? this.ledgerRows.filter(r => r.ledgerId) : []
    };

    this.saving.set(true);
    this.busy.postVoucher(payload).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.notify.success('Voucher Posted', res.message || 'Voucher saved.');
        this.narration = '';
        this.loadData();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Post Failed', err?.error?.message || 'Could not post voucher.');
      }
    });
  }

  cancelVoucher(v: any): void {
    const cId = this.busy.activeCompanyId();
    if (!cId) return;
    this.busy.cancelVoucher(v.voucherId, cId).subscribe({
      next: () => {
        this.notify.success('Cancelled', `Voucher ${v.voucherNo} cancelled.`);
        this.loadData();
      }
    });
  }
}
