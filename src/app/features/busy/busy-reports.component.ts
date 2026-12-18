import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BusyAccountingService } from '../../core/services/busy-accounting.service';

@Component({
  selector: 'app-busy-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Financial, GST &amp; Audit Reports</h1>
          <p class="shop-subtitle">Trial Balance, Profit &amp; Loss, Balance Sheet, Ledger Statement, GST Summary &amp; Audit Trail.</p>
        </div>
        <button (click)="downloadCsv()" class="btn-excel">⬇ Download Excel</button>
      </div>

      <div class="tab-bar">
        <button (click)="tab.set('tb')" [class.tab-active]="tab() === 'tb'" class="tab-btn">⚖ Trial Balance</button>
        <button (click)="tab.set('pl')" [class.tab-active]="tab() === 'pl'" class="tab-btn">📈 Profit &amp; Loss</button>
        <button (click)="tab.set('bs')" [class.tab-active]="tab() === 'bs'" class="tab-btn">🏦 Balance Sheet</button>
        <button (click)="tab.set('ledger')" [class.tab-active]="tab() === 'ledger'" class="tab-btn">📒 General Ledger</button>
        <button (click)="tab.set('gst')" [class.tab-active]="tab() === 'gst'" class="tab-btn">🧾 GST (GSTR-1 / 3B)</button>
        <button (click)="tab.set('audit')" [class.tab-active]="tab() === 'audit'" class="tab-btn">🔒 Audit Trail</button>
      </div>

      <!-- TRIAL BALANCE -->
      @if (tab() === 'tb') {
        <div class="shop-card">
          <div class="totals-strip">
            <span>Closing Debit: <strong>₹{{ tbTotalDr().toLocaleString('en-IN') }}</strong></span>
            <span>Closing Credit: <strong>₹{{ tbTotalCr().toLocaleString('en-IN') }}</strong></span>
          </div>
          <table class="shop-table">
            <thead><tr><th>Ledger</th><th>Group</th><th class="text-right">Opening</th><th class="text-right">Period Dr</th><th class="text-right">Period Cr</th><th class="text-right">Closing Dr</th><th class="text-right">Closing Cr</th></tr></thead>
            <tbody>
              @for (r of trialBalance(); track r.ledgerId) {
                <tr>
                  <td class="font-semibold">{{ r.ledgerName }}</td>
                  <td>{{ r.groupName }}</td>
                  <td class="text-right">₹{{ (r.openingDebit - r.openingCredit).toLocaleString('en-IN') }}</td>
                  <td class="text-right">₹{{ r.periodDebit.toLocaleString('en-IN') }}</td>
                  <td class="text-right">₹{{ r.periodCredit.toLocaleString('en-IN') }}</td>
                  <td class="text-right font-semibold">₹{{ r.closingDebit.toLocaleString('en-IN') }}</td>
                  <td class="text-right font-semibold">₹{{ r.closingCredit.toLocaleString('en-IN') }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- PROFIT & LOSS -->
      @if (tab() === 'pl') {
        <div class="two-col">
          <div class="shop-card">
            <h3 class="card-title">Expenses (Debit)</h3>
            <table class="shop-table">
              @for (r of expenseRows(); track r.ledgerId) {
                <tr><td>{{ r.ledgerName }}</td><td class="text-right font-semibold">₹{{ (r.closingDebit - r.closingCredit).toLocaleString('en-IN') }}</td></tr>
              }
              <tr class="sum-tr"><td>Total Expenses</td><td class="text-right">₹{{ totalExpense().toLocaleString('en-IN') }}</td></tr>
            </table>
          </div>
          <div class="shop-card">
            <h3 class="card-title">Income (Credit)</h3>
            <table class="shop-table">
              @for (r of incomeRows(); track r.ledgerId) {
                <tr><td>{{ r.ledgerName }}</td><td class="text-right font-semibold">₹{{ (r.closingCredit - r.closingDebit).toLocaleString('en-IN') }}</td></tr>
              }
              <tr class="sum-tr"><td>Total Income</td><td class="text-right">₹{{ totalIncome().toLocaleString('en-IN') }}</td></tr>
              <tr class="sum-tr"><td>Net Profit / (Loss)</td><td class="text-right">₹{{ (totalIncome() - totalExpense()).toLocaleString('en-IN') }}</td></tr>
            </table>
          </div>
        </div>
      }

      <!-- BALANCE SHEET -->
      @if (tab() === 'bs') {
        <div class="two-col">
          <div class="shop-card">
            <h3 class="card-title">Liabilities</h3>
            <table class="shop-table">
              @for (r of liabilityRows(); track r.ledgerId) {
                <tr><td>{{ r.ledgerName }}</td><td class="text-right font-semibold">₹{{ (r.closingCredit - r.closingDebit).toLocaleString('en-IN') }}</td></tr>
              }
              <tr><td>Current Year Net Profit</td><td class="text-right font-semibold">₹{{ (totalIncome() - totalExpense()).toLocaleString('en-IN') }}</td></tr>
            </table>
          </div>
          <div class="shop-card">
            <h3 class="card-title">Assets</h3>
            <table class="shop-table">
              @for (r of assetRows(); track r.ledgerId) {
                <tr><td>{{ r.ledgerName }}</td><td class="text-right font-semibold">₹{{ (r.closingDebit - r.closingCredit).toLocaleString('en-IN') }}</td></tr>
              }
            </table>
          </div>
        </div>
      }

      <!-- GENERAL LEDGER -->
      @if (tab() === 'ledger') {
        <div class="shop-card">
          <div class="filter-bar">
            <select [(ngModel)]="selectedLedgerId" (ngModelChange)="loadLedgerStmt()" class="inp" style="max-width: 320px;">
              <option value="">-- Select Ledger --</option>
              @for (l of ledgers(); track l.ledgerId) {
                <option [value]="l.ledgerId">{{ l.ledgerName }}</option>
              }
            </select>
          </div>
          <table class="shop-table">
            <thead><tr><th>Date</th><th>Voucher No</th><th>Type</th><th>Narration</th><th class="text-right">Debit</th><th class="text-right">Credit</th></tr></thead>
            <tbody>
              @for (s of ledgerStmt(); track $index) {
                <tr>
                  <td>{{ s.EntryDate | date:'dd MMM yyyy' }}</td>
                  <td class="font-semibold">{{ s.VoucherNo }}</td>
                  <td>{{ s.TypeName }}</td>
                  <td>{{ s.LineNarration || s.Narration || '-' }}</td>
                  <td class="text-right">₹{{ (s.DebitAmount || 0).toLocaleString('en-IN') }}</td>
                  <td class="text-right">₹{{ (s.CreditAmount || 0).toLocaleString('en-IN') }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- GST SUMMARY -->
      @if (tab() === 'gst' && gst()) {
        <div class="two-col">
          <div class="shop-card">
            <h3 class="card-title">GSTR-1 (Output Tax on Sales)</h3>
            <table class="shop-table">
              <tr><td>Outward Taxable Value</td><td class="text-right font-semibold">₹{{ gst().outwardTaxable.toLocaleString('en-IN') }}</td></tr>
              <tr><td>Output CGST</td><td class="text-right">₹{{ gst().outputCGST.toLocaleString('en-IN') }}</td></tr>
              <tr><td>Output SGST</td><td class="text-right">₹{{ gst().outputSGST.toLocaleString('en-IN') }}</td></tr>
              <tr><td>Output IGST</td><td class="text-right">₹{{ gst().outputIGST.toLocaleString('en-IN') }}</td></tr>
              <tr class="sum-tr"><td>Total Output Tax</td><td class="text-right">₹{{ gst().outputTotal.toLocaleString('en-IN') }}</td></tr>
            </table>
          </div>
          <div class="shop-card">
            <h3 class="card-title">GSTR-3B (Input ITC &amp; Net Payable)</h3>
            <table class="shop-table">
              <tr><td>Inward Taxable Value</td><td class="text-right font-semibold">₹{{ gst().inwardTaxable.toLocaleString('en-IN') }}</td></tr>
              <tr><td>Total Input Tax Credit (ITC)</td><td class="text-right">₹{{ gst().inputTotal.toLocaleString('en-IN') }}</td></tr>
              <tr class="sum-tr"><td>Net GST Payable</td><td class="text-right">₹{{ gst().netGstPayable.toLocaleString('en-IN') }}</td></tr>
              <tr><td>ITC Carried Forward</td><td class="text-right">₹{{ gst().itcCarriedForward.toLocaleString('en-IN') }}</td></tr>
            </table>
          </div>
        </div>
      }

      <!-- AUDIT TRAIL -->
      @if (tab() === 'audit') {
        <div class="shop-card">
          <table class="shop-table">
            <thead><tr><th>Time</th><th>Entity</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              @for (a of auditLogs(); track a.AuditId) {
                <tr>
                  <td>{{ a.CreatedAt | date:'dd MMM yyyy HH:mm' }}</td>
                  <td>{{ a.EntityName }}</td>
                  <td class="font-semibold">{{ a.Action }}</td>
                  <td>{{ a.Details }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .btn-excel { background: #15803d; color: #fff; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; border: none; cursor: pointer; }
    .tab-bar { display: flex; gap: 0.45rem; flex-wrap: wrap; background: #fff; padding: 0.5rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .tab-btn { padding: 0.55rem 0.95rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.85rem; color: #475569; cursor: pointer; }
    .tab-active { background: #f0fdfa !important; color: #0f766e !important; }
    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; overflow-x: auto; }
    .two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; margin: 0 0 0.85rem; color: #0f172a; }
    .totals-strip { display: flex; gap: 1.5rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
    .filter-bar { margin-bottom: 0.9rem; }
    .inp { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.65rem 0.5rem; border-bottom: 1px solid #f1f5f9; }
    .sum-tr td { font-weight: 700; border-top: 2px solid #cbd5e1; background: #f8fafc; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
  `]
})
export class BusyReportsComponent implements OnInit {
  private busy = inject(BusyAccountingService);

  tab = signal<'tb' | 'pl' | 'bs' | 'ledger' | 'gst' | 'audit'>('tb');
  trialBalance = signal<any[]>([]);
  ledgers = signal<any[]>([]);
  ledgerStmt = signal<any[]>([]);
  gst = signal<any | null>(null);
  auditLogs = signal<any[]>([]);
  selectedLedgerId = '';

  tbTotalDr = computed(() => this.trialBalance().reduce((s, r) => s + (r.closingDebit || 0), 0));
  tbTotalCr = computed(() => this.trialBalance().reduce((s, r) => s + (r.closingCredit || 0), 0));
  expenseRows = computed(() => this.trialBalance().filter(r => r.nature === 'Expense'));
  incomeRows = computed(() => this.trialBalance().filter(r => r.nature === 'Income'));
  assetRows = computed(() => this.trialBalance().filter(r => r.nature === 'Asset'));
  liabilityRows = computed(() => this.trialBalance().filter(r => r.nature === 'Liability'));
  totalExpense = computed(() => this.expenseRows().reduce((s, r) => s + (r.closingDebit - r.closingCredit), 0));
  totalIncome = computed(() => this.incomeRows().reduce((s, r) => s + (r.closingCredit - r.closingDebit), 0));

  ngOnInit(): void {
    const cId = this.busy.activeCompanyId();
    const fyId = this.busy.activeFyId();
    if (!cId || !fyId) return;

    this.busy.getTrialBalance(cId, fyId).subscribe(res => this.trialBalance.set(res.data || []));
    this.busy.getLedgers(cId, fyId).subscribe(res => this.ledgers.set(res.data || []));
    this.busy.getGstSummary(cId, fyId).subscribe(res => this.gst.set(res.data || null));
    this.busy.getAuditLogs(cId).subscribe(res => this.auditLogs.set(res.data || []));
  }

  loadLedgerStmt(): void {
    const cId = this.busy.activeCompanyId();
    const fyId = this.busy.activeFyId();
    if (!cId || !fyId || !this.selectedLedgerId) return;
    this.busy.getLedgerStatement(cId, fyId, this.selectedLedgerId).subscribe(res => this.ledgerStmt.set(res.data || []));
  }

  downloadCsv(): void {
    const headers = ['Ledger', 'Group', 'Nature', 'Closing Dr', 'Closing Cr'];
    const rows = this.trialBalance().map(r => [r.ledgerName, r.groupName, r.nature, r.closingDebit, r.closingCredit]);
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BUSY_Trial_Balance.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
