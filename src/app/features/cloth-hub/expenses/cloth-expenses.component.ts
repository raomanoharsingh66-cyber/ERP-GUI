import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothExpense,
  ClothExpenseSummary,
  CreateClothExpenseRequest
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="expenses-page animate-fade-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; STORE OPERATIONS & OVERHEADS</span>
          </div>
          <h1 class="page-title mt-1">Shop Operational Expenses & Petty Cash</h1>
          <p class="page-subtitle">Track daily counter expenses, tea & refreshments, alteration tailoring wages, branded packaging bags, and utilities.</p>
        </div>

        <div class="header-actions">
          <button (click)="openCreateModal()" class="btn btn-primary">
            <span>+ Record Expense Voucher</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-purple">☕</div>
          <div>
            <span class="kpi-label">Today's Store Expenses</span>
            <div class="kpi-value text-purple">₹{{ summary()?.todayExpenses || 0 | number:'1.2-2' }}</div>
            <span class="kpi-sub">Petty cash & daily costs</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-blue">📅</div>
          <div>
            <span class="kpi-label">Month-to-Date Expenses</span>
            <div class="kpi-value text-blue">₹{{ summary()?.monthExpenses || 0 | number:'1.2-2' }}</div>
            <span class="kpi-sub">Current calendar month</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-amber">🧾</div>
          <div>
            <span class="kpi-label">Total Expense Vouchers</span>
            <div class="kpi-value text-amber">{{ summary()?.totalExpensesCount || 0 }}</div>
            <span class="kpi-sub">Total ₹{{ summary()?.totalExpenses || 0 | number:'1.0-0' }}</span>
          </div>
        </div>
      </div>

      <!-- Category Filter Pills -->
      <div class="glass-card filter-toolbar">
        <div class="cat-filter-tabs">
          <button
            class="filter-chip"
            [class.active]="selectedCategory === 'All'"
            (click)="setCategory('All')"
          >
            All Expenses
          </button>
          <button
            class="filter-chip"
            [class.active]="selectedCategory === 'Staff Welfare / Tea & Snacks'"
            (click)="setCategory('Staff Welfare / Tea & Snacks')"
          >
            ☕ Tea & Snacks
          </button>
          <button
            class="filter-chip"
            [class.active]="selectedCategory === 'Packaging, Bags & Tags'"
            (click)="setCategory('Packaging, Bags & Tags')"
          >
            🛍️ Packaging & Bags
          </button>
          <button
            class="filter-chip"
            [class.active]="selectedCategory === 'Tailoring & Alterations'"
            (click)="setCategory('Tailoring & Alterations')"
          >
            ✂️ Tailoring & Alterations
          </button>
          <button
            class="filter-chip"
            [class.active]="selectedCategory === 'Shop Utility / Power'"
            (click)="setCategory('Shop Utility / Power')"
          >
            💡 Utilities / Power
          </button>
        </div>
      </div>

      <!-- Expenses Vouchers Table -->
      <div class="glass-card table-card">
        <div class="table-responsive" *ngIf="!isLoading(); else loadingTpl">
          <table class="data-table" *ngIf="expenses().length > 0; else noExpensesTpl">
            <thead>
              <tr>
                <th>Voucher #</th>
                <th>Date</th>
                <th>Expense Category</th>
                <th>Paid To / Vendor</th>
                <th>Payment Mode</th>
                <th>Description / Notes</th>
                <th class="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let exp of expenses()">
                <td><span class="font-bold text-primary">{{ exp.voucherNumber }}</span></td>
                <td class="text-muted text-sm">{{ exp.expenseDate | date:'dd MMM yyyy' }}</td>
                <td><span class="category-pill">{{ exp.expenseCategory }}</span></td>
                <td><strong class="text-white">{{ exp.paidTo || '—' }}</strong></td>
                <td><span class="pay-mode-pill">{{ exp.paymentMode }}</span></td>
                <td class="text-muted text-sm">{{ exp.notes || '—' }}</td>
                <td class="text-right font-bold text-emerald text-base">
                  ₹{{ exp.amount | number:'1.2-2' }}
                </td>
              </tr>
            </tbody>
          </table>

          <ng-template #noExpensesTpl>
            <div class="empty-state">
              <span class="empty-icon">☕</span>
              <h3>No Expenses Recorded</h3>
              <p>Record your first store expense voucher to maintain petty cash accounting.</p>
              <button class="btn btn-primary mt-2" (click)="openCreateModal()">
                <span>+ Record First Voucher</span>
              </button>
            </div>
          </ng-template>
        </div>

        <ng-template #loadingTpl>
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Loading expense register...</span>
          </div>
        </ng-template>
      </div>

      <!-- CREATE EXPENSE MODAL -->
      <div class="modal-backdrop" *ngIf="showCreateModal()">
        <div class="modal-card animate-scale-up">
          <div class="modal-header">
            <h3 class="modal-title">Record Store Expense Voucher</h3>
            <button class="modal-close" (click)="showCreateModal.set(false)">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Expense Category *</label>
              <select class="form-select" [(ngModel)]="newExpense.expenseCategory">
                <option value="Staff Welfare / Tea & Snacks">Staff Welfare / Tea & Snacks</option>
                <option value="Packaging, Bags & Tags">Packaging, Bags & Tags</option>
                <option value="Tailoring & Alterations">Tailoring & Alterations Wages</option>
                <option value="Shop Utility / Power">Shop Utility / Power & AC</option>
                <option value="Shop Rent & Maintenance">Shop Rent & Maintenance</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
            </div>

            <div class="form-row-2 mt-3">
              <div class="form-group">
                <label class="form-label">Amount (₹) *</label>
                <input type="number" class="form-input" [(ngModel)]="newExpense.amount" placeholder="e.g. 450" />
              </div>
              <div class="form-group">
                <label class="form-label">Payment Mode</label>
                <select class="form-select" [(ngModel)]="newExpense.paymentMode">
                  <option value="Cash">Cash (Petty Cash)</option>
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Paid To / Vendor Name</label>
              <input type="text" class="form-input" [(ngModel)]="newExpense.paidTo" placeholder="e.g. Master Tailor Aslam" />
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Voucher Notes / Purpose</label>
              <input type="text" class="form-input" [(ngModel)]="newExpense.notes" placeholder="e.g. Customer trouser shortening charges" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCreateModal.set(false)">Cancel</button>
            <button class="btn btn-primary" (click)="submitCreateExpense()" [disabled]="newExpense.amount <= 0">
              <span>Save Expense Voucher</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .expenses-page { padding: 24px; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; gap: 16px; }
    .brand-pill { display: inline-flex; align-items: center; gap: 8px; background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.25); color: #c084fc; padding: 4px 12px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; }
    .pill-dot { width: 6px; height: 6px; background: #c084fc; border-radius: 50%; }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #f8fafc; margin: 0; }
    .page-subtitle { color: #94a3b8; font-size: 0.88rem; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 12px; }

    .kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .kpi-card { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); }
    .kpi-icon-wrap { width: 48px; height: 48px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; }
    .bg-purple { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
    .bg-blue { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .bg-amber { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
    .kpi-label { font-size: 0.75rem; color: #94a3b8; }
    .kpi-value { font-size: 1.4rem; font-weight: 800; line-height: 1.2; margin: 2px 0; }
    .kpi-sub { font-size: 0.72rem; color: #64748b; }

    .filter-toolbar { padding: 10px 14px; border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 20px; }
    .cat-filter-tabs { display: flex; gap: 8px; overflow-x: auto; }
    .filter-chip { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: #94a3b8; padding: 6px 14px; border-radius: 20px; font-size: 0.8rem; cursor: pointer; white-space: nowrap; }
    .filter-chip:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
    .filter-chip.active { background: #4f46e5; border-color: #6366f1; color: #fff; font-weight: 600; }

    .table-card { border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); overflow: hidden; }
    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    .data-table th { padding: 12px 16px; background: rgba(15, 23, 42, 0.5); color: #94a3b8; font-weight: 600; text-align: left; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); vertical-align: middle; }

    .category-pill { background: rgba(255, 255, 255, 0.06); padding: 3px 8px; border-radius: 6px; font-size: 0.75rem; color: #cbd5e1; }
    .pay-mode-pill { background: rgba(56, 189, 248, 0.15); color: #38bdf8; padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; font-weight: 600; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.8); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .modal-card { background: #1e293b; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 14px; width: 100%; max-width: 480px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.6); overflow: hidden; }
    .modal-header { padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); display: flex; justify-content: space-between; align-items: center; }
    .modal-title { margin: 0; font-size: 1.15rem; color: #fff; }
    .modal-close { background: none; border: none; color: #94a3b8; font-size: 1.2rem; cursor: pointer; }
    .modal-body { padding: 18px 20px; }
    .modal-footer { padding: 12px 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); display: flex; justify-content: flex-end; gap: 10px; }

    .form-group label { display: block; font-size: 0.75rem; color: #94a3b8; margin-bottom: 4px; }
    .form-input, .form-select { width: 100%; height: 36px; background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 6px; color: #fff; padding: 0 10px; font-size: 0.85rem; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

    .empty-state { padding: 48px; text-align: center; color: #64748b; }
    .empty-icon { font-size: 3rem; margin-bottom: 8px; display: block; }
    .loading-state { padding: 60px; text-align: center; color: #94a3b8; }
  `]
})
export class ClothExpensesComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);

  expenses = signal<ClothExpense[]>([]);
  summary = signal<ClothExpenseSummary | null>(null);
  isLoading = signal(false);
  selectedCategory = 'All';

  showCreateModal = signal(false);
  newExpense: CreateClothExpenseRequest = {
    expenseCategory: 'Staff Welfare / Tea & Snacks',
    amount: 0,
    paymentMode: 'Cash'
  };

  ngOnInit(): void {
    this.loadSummary();
    this.loadExpenses();
  }

  loadSummary(): void {
    this.clothHubService.getExpenseSummary().subscribe({
      next: (res) => {
        if (res.data) this.summary.set(res.data);
      }
    });
  }

  loadExpenses(): void {
    this.isLoading.set(true);
    const cat = this.selectedCategory === 'All' ? undefined : this.selectedCategory;

    this.clothHubService.getExpenses(undefined, undefined, cat).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) this.expenses.set(res.data);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  setCategory(cat: string): void {
    this.selectedCategory = cat;
    this.loadExpenses();
  }

  openCreateModal(): void {
    this.newExpense = {
      expenseCategory: 'Staff Welfare / Tea & Snacks',
      amount: 0,
      paymentMode: 'Cash',
      paidTo: '',
      notes: ''
    };
    this.showCreateModal.set(true);
  }

  submitCreateExpense(): void {
    if (this.newExpense.amount <= 0) return;

    this.clothHubService.createExpense(this.newExpense).subscribe({
      next: (res) => {
        this.showCreateModal.set(false);
        this.notify.success(`Expense voucher ${res.data?.voucherNumber} recorded!`);
        this.loadExpenses();
        this.loadSummary();
      },
      error: () => {
        this.notify.error('Failed to record expense voucher.');
      }
    });
  }
}
