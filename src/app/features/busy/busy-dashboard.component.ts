import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BusyAccountingService } from '../../core/services/busy-accounting.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-busy-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">BUSY Accounting Dashboard</h1>
          <p class="shop-subtitle">Multi-Company Double-Entry Accounting, GST &amp; Inventory Overview.</p>
        </div>
        <div class="header-ctrls">
          <select [(ngModel)]="selectedCompanyId" (ngModelChange)="onCompanyChange($event)" class="shop-input" style="min-width: 180px;">
            <option value="">-- Select Company --</option>
            @for (c of companies(); track c.companyId) {
              <option [value]="c.companyId">{{ c.companyName }}</option>
            }
          </select>
          <select [(ngModel)]="selectedFyId" (ngModelChange)="onFyChange($event)" class="shop-input" style="min-width: 120px;">
            @for (fy of financialYears(); track fy.financialYearId) {
              <option [value]="fy.financialYearId">FY {{ fy.yearCode }}</option>
            }
          </select>
          <button (click)="showNewCompany.set(true)" class="btn-teal">+ New Company</button>
        </div>
      </div>

      @if (!selectedCompanyId) {
        <div class="empty-hero">
          <h3>No Company Selected</h3>
          <p>Click <strong>+ New Company</strong> above to create your first company (auto-creates Account Groups, System Ledgers, Units, GST Slabs, and Voucher Series).</p>
          <button (click)="showNewCompany.set(true)" class="btn-teal mt-2">+ Create First Company</button>
        </div>
      } @else {
        <!-- 9 Live Accounting KPI Cards -->
        <div class="kpi-grid">
          <div class="kpi-card border-blue">
            <span class="kpi-lbl">Total Sales</span>
            <span class="kpi-val">₹{{ (dash()?.totalSales || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-purple">
            <span class="kpi-lbl">Total Purchase</span>
            <span class="kpi-val">₹{{ (dash()?.totalPurchase || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-amber">
            <span class="kpi-lbl">Receivables (Debtors)</span>
            <span class="kpi-val">₹{{ (dash()?.totalReceivables || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-rose">
            <span class="kpi-lbl">Payables (Creditors)</span>
            <span class="kpi-val">₹{{ (dash()?.totalPayables || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-green">
            <span class="kpi-lbl">Cash Balance</span>
            <span class="kpi-val">₹{{ (dash()?.cashBalance || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-teal">
            <span class="kpi-lbl">Bank Balance</span>
            <span class="kpi-val">₹{{ (dash()?.bankBalance || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-indigo">
            <span class="kpi-lbl">Stock Value</span>
            <span class="kpi-val">₹{{ (dash()?.stockValue || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-orange">
            <span class="kpi-lbl">Total Expenses</span>
            <span class="kpi-val">₹{{ (dash()?.totalExpenses || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="kpi-card border-green">
            <span class="kpi-lbl">Net Profit</span>
            <span class="kpi-val" [class.text-rose]="(dash()?.netProfit || 0) < 0">
              ₹{{ (dash()?.netProfit || 0).toLocaleString('en-IN') }}
            </span>
          </div>
          <div class="kpi-card border-amber">
            <span class="kpi-lbl">Low Stock Alerts</span>
            <span class="kpi-val">{{ dash()?.lowStockCount || 0 }} Items</span>
          </div>
        </div>

        <!-- Quick Shortcuts -->
        <div class="shortcut-row">
          <a routerLink="/busy/vouchers" class="sc-card">🧾 New Voucher (Sales / Purchase / Payment / Receipt)</a>
          <a routerLink="/busy/masters" class="sc-card">📒 Ledgers &amp; Items Master</a>
          <a routerLink="/busy/reports" class="sc-card">📊 Trial Balance, P&amp;L, Balance Sheet &amp; GST</a>
        </div>
      }

      <!-- Create Company Modal -->
      @if (showNewCompany()) {
        <div class="modal-backdrop" (click)="showNewCompany.set(false)">
          <div class="modal-box" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <h3>Create New Company</h3>
              <button (click)="showNewCompany.set(false)" class="close-btn">&times;</button>
            </div>
            <div class="modal-body">
              <div class="row-2">
                <div class="fg">
                  <label>Company Code *</label>
                  <input type="text" [(ngModel)]="compForm.companyCode" placeholder="SHIDHARTH" class="shop-input" />
                </div>
                <div class="fg">
                  <label>Company Name *</label>
                  <input type="text" [(ngModel)]="compForm.companyName" placeholder="Shidharth Enterprises" class="shop-input" />
                </div>
              </div>
              <div class="row-2">
                <div class="fg">
                  <label>GSTIN (Optional)</label>
                  <input type="text" [(ngModel)]="compForm.gstin" placeholder="24AABCU9603R1ZM" class="shop-input" />
                </div>
                <div class="fg">
                  <label>State Code</label>
                  <input type="text" [(ngModel)]="compForm.stateCode" placeholder="24" class="shop-input" />
                </div>
              </div>
              <div class="row-2">
                <div class="fg">
                  <label>Financial Year Code *</label>
                  <input type="text" [(ngModel)]="compForm.yearCode" placeholder="2026-27" class="shop-input" />
                </div>
                <div class="fg">
                  <label>Phone</label>
                  <input type="text" [(ngModel)]="compForm.phone" class="shop-input" />
                </div>
              </div>
              <div class="fg">
                <label>Address</label>
                <input type="text" [(ngModel)]="compForm.address" class="shop-input" />
              </div>
            </div>
            <div class="modal-foot">
              <button (click)="showNewCompany.set(false)" class="btn-outline">Cancel</button>
              <button (click)="createCompany()" [disabled]="saving()" class="btn-teal">
                {{ saving() ? 'Creating...' : 'Create Company' }}
              </button>
            </div>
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
    .header-ctrls { display: flex; gap: 0.6rem; flex-wrap: wrap; align-items: center; }
    .shop-input { padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .btn-teal { background: #0f766e; color: #fff; padding: 0.6rem 1.1rem; border-radius: 9px; font-weight: 600; border: none; cursor: pointer; font-size: 0.875rem; }
    .btn-outline { background: #fff; color: #334155; padding: 0.6rem 1rem; border-radius: 9px; font-weight: 600; border: 1px solid #cbd5e1; cursor: pointer; }
    .mt-2 { margin-top: 0.75rem; }

    .empty-hero { background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px; padding: 3rem 1.5rem; text-align: center; color: #475569; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 0.9rem; }
    .kpi-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; display: flex; flex-direction: column; gap: 0.3rem; border-left: 4px solid #0f766e; }
    .border-blue { border-left-color: #2563eb; } .border-purple { border-left-color: #7c3aed; }
    .border-amber { border-left-color: #d97706; } .border-rose { border-left-color: #dc2626; }
    .border-green { border-left-color: #16a34a; } .border-teal { border-left-color: #0f766e; }
    .border-indigo { border-left-color: #4f46e5; } .border-orange { border-left-color: #ea580c; }
    .kpi-lbl { font-size: 0.8rem; font-weight: 600; color: #64748b; }
    .kpi-val { font-size: 1.4rem; font-weight: 800; color: #0f172a; }
    .text-rose { color: #dc2626; }

    .shortcut-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 0.9rem; }
    .sc-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; font-weight: 600; color: #0f766e; text-decoration: none; transition: all 0.15s; }
    .sc-card:hover { border-color: #0f766e; background: #f0fdfa; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 500px; overflow: hidden; }
    .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; }
    .modal-head h3 { margin: 0; font-size: 1.05rem; font-weight: 700; }
    .close-btn { background: none; border: none; font-size: 1.5rem; color: #64748b; cursor: pointer; }
    .modal-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.8rem; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .fg { display: flex; flex-direction: column; gap: 0.25rem; }
    .fg label { font-size: 0.8rem; font-weight: 600; color: #334155; }
    .modal-foot { padding: 0.9rem 1.25rem; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 0.5rem; background: #f8fafc; }
  `]
})
export class BusyDashboardComponent implements OnInit {
  private busy = inject(BusyAccountingService);
  private notify = inject(NotificationService);

  companies = signal<any[]>([]);
  financialYears = signal<any[]>([]);
  dash = signal<any | null>(null);
  showNewCompany = signal(false);
  saving = signal(false);

  selectedCompanyId = this.busy.activeCompanyId();
  selectedFyId = this.busy.activeFyId();

  compForm = {
    companyCode: '',
    companyName: '',
    gstin: '',
    stateCode: '24',
    yearCode: '2026-27',
    phone: '',
    address: ''
  };

  ngOnInit(): void {
    this.loadCompanies();
  }

  loadCompanies(): void {
    this.busy.getCompanies().subscribe({
      next: (res) => {
        const list = res.data || [];
        this.companies.set(list);
        if (list.length > 0 && !this.selectedCompanyId) {
          this.selectedCompanyId = list[0].companyId;
          this.onCompanyChange(this.selectedCompanyId);
        } else if (this.selectedCompanyId) {
          this.onCompanyChange(this.selectedCompanyId);
        }
      },
      error: () => {}
    });
  }

  onCompanyChange(companyId: string): void {
    this.selectedCompanyId = companyId;
    if (!companyId) return;
    this.busy.getFinancialYears(companyId).subscribe({
      next: (res) => {
        const fys = res.data || [];
        this.financialYears.set(fys);
        const cur = fys.find((f: any) => f.isCurrent) || fys[0];
        if (cur) {
          this.selectedFyId = cur.financialYearId;
          this.busy.setContext(companyId, this.selectedFyId);
          this.loadDashboard();
        }
      }
    });
  }

  onFyChange(fyId: string): void {
    this.selectedFyId = fyId;
    this.busy.setContext(this.selectedCompanyId, fyId);
    this.loadDashboard();
  }

  loadDashboard(): void {
    if (!this.selectedCompanyId || !this.selectedFyId) return;
    this.busy.getDashboard(this.selectedCompanyId, this.selectedFyId).subscribe({
      next: (res) => this.dash.set(res.data || null),
      error: () => {}
    });
  }

  createCompany(): void {
    if (!this.compForm.companyName.trim() || !this.compForm.companyCode.trim()) {
      this.notify.warning('Required', 'Enter Company Code and Name.');
      return;
    }
    this.saving.set(true);
    this.busy.createCompany({
      ...this.compForm,
      startDate: '2026-04-01',
      endDate: '2027-03-31'
    }).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.showNewCompany.set(false);
        this.notify.success('Company Created', 'Company & default masters initialized.');
        const cId = res.data?.company?.companyId;
        const fId = res.data?.financialYear?.financialYearId;
        if (cId && fId) {
          this.selectedCompanyId = cId;
          this.selectedFyId = fId;
          this.busy.setContext(cId, fId);
        }
        this.loadCompanies();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.error('Failed', err?.error?.message || 'Could not create company. Ensure SQL [busy] tables exist.');
      }
    });
  }
}
