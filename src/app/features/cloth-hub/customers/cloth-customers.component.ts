import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothCustomer,
  CreateClothCustomerRequest,
  SettleCustomerCreditRequest
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="customers-page animate-fade-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; CUSTOMER RELATIONSHIPS & CREDIT</span>
          </div>
          <h1 class="page-title mt-1">Customer Accounts & Store Credit Ledger</h1>
          <p class="page-subtitle">Manage customer profiles, credit limits, outstanding balances, and record payment settlements.</p>
        </div>

        <div class="header-actions">
          <button (click)="openCreateModal()" class="btn btn-primary">
            <span>+ Register Customer</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-blue">👥</div>
          <div>
            <span class="kpi-label">Registered Customers</span>
            <div class="kpi-value text-blue">{{ customers().length }}</div>
            <span class="kpi-sub">Active retail accounts</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-amber">📝</div>
          <div>
            <span class="kpi-label">Total Outstanding Credit</span>
            <div class="kpi-value text-amber">₹{{ totalOutstanding() | number:'1.2-2' }}</div>
            <span class="kpi-sub">{{ debtorsCount() }} customers with balance</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-emerald">💎</div>
          <div>
            <span class="kpi-label">Total Customer Spend</span>
            <div class="kpi-value text-emerald">₹{{ totalSpent() | number:'1.2-2' }}</div>
            <span class="kpi-sub">Lifetime garment purchases</span>
          </div>
        </div>
      </div>

      <!-- Search Toolbar -->
      <div class="glass-card filter-toolbar">
        <div class="search-wrap">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            class="form-input search-input"
            placeholder="Search by customer name, mobile number, city..."
            [(ngModel)]="searchTerm"
            (input)="loadCustomers()"
          />
        </div>
      </div>

      <!-- Customers Table -->
      <div class="glass-card table-card">
        <div class="table-responsive" *ngIf="!isLoading(); else loadingTpl">
          <table class="data-table" *ngIf="customers().length > 0; else noCustomersTpl">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Mobile</th>
                <th>City</th>
                <th class="text-right">Credit Limit</th>
                <th class="text-right">Outstanding Due</th>
                <th class="text-right">Available Credit</th>
                <th class="text-center">Visits</th>
                <th class="text-right">Total Spent</th>
                <th class="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of customers()">
                <td>
                  <strong class="text-white">{{ c.customerName }}</strong>
                  <div class="text-xs text-muted" *ngIf="c.notes">{{ c.notes }}</div>
                </td>
                <td class="font-mono text-sm text-muted">{{ c.phone || '—' }}</td>
                <td>{{ c.city || '—' }}</td>
                <td class="text-right text-muted">₹{{ c.creditLimit | number:'1.0-0' }}</td>
                <td class="text-right">
                  <span
                    class="badge-due font-bold"
                    [class.has-due]="c.currentOutstanding > 0"
                    [class.zero-due]="c.currentOutstanding === 0"
                  >
                    ₹{{ c.currentOutstanding | number:'1.2-2' }}
                  </span>
                </td>
                <td class="text-right text-emerald font-medium">₹{{ c.availableCredit | number:'1.0-0' }}</td>
                <td class="text-center"><span class="badge-visits">{{ c.totalVisitsCount }}</span></td>
                <td class="text-right text-muted font-medium">₹{{ c.totalSpentAmount | number:'1.2-2' }}</td>
                <td class="text-center">
                  <button
                    class="btn btn-secondary btn-sm"
                    [disabled]="c.currentOutstanding <= 0"
                    (click)="openSettleModal(c)"
                  >
                    <span>Receive Pay</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>

          <ng-template #noCustomersTpl>
            <div class="empty-state">
              <span class="empty-icon">👥</span>
              <h3>No Customer Records Found</h3>
              <p>Add walk-in and regular customers to offer store credit and track shopping history.</p>
              <button class="btn btn-primary mt-2" (click)="openCreateModal()">
                <span>+ Register First Customer</span>
              </button>
            </div>
          </ng-template>
        </div>

        <ng-template #loadingTpl>
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Loading customer accounts...</span>
          </div>
        </ng-template>
      </div>

      <!-- CREATE CUSTOMER MODAL -->
      <div class="modal-backdrop" *ngIf="showCreateModal()">
        <div class="modal-card animate-scale-up">
          <div class="modal-header">
            <h3 class="modal-title">Register Retail Customer</h3>
            <button class="modal-close" (click)="showCreateModal.set(false)">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Full Name *</label>
              <input type="text" class="form-input" [(ngModel)]="newCustomer.customerName" placeholder="e.g. Ramesh Kumar" />
            </div>
            <div class="form-group mt-2">
              <label class="form-label">Mobile Number *</label>
              <input type="tel" class="form-input" [(ngModel)]="newCustomer.phone" placeholder="10-digit mobile" />
            </div>
            <div class="form-row-2 mt-2">
              <div class="form-group">
                <label class="form-label">City</label>
                <input type="text" class="form-input" [(ngModel)]="newCustomer.city" placeholder="City name" />
              </div>
              <div class="form-group">
                <label class="form-label">Credit Limit (₹)</label>
                <input type="number" class="form-input" [(ngModel)]="newCustomer.creditLimit" placeholder="5000" />
              </div>
            </div>
            <div class="form-group mt-2">
              <label class="form-label">Special Preferences / Notes</label>
              <input type="text" class="form-input" [(ngModel)]="newCustomer.notes" placeholder="e.g. Prefers slim fit, Size 40" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCreateModal.set(false)">Cancel</button>
            <button class="btn btn-primary" (click)="submitCreateCustomer()" [disabled]="!newCustomer.customerName.trim()">
              <span>Save Customer</span>
            </button>
          </div>
        </div>
      </div>

      <!-- SETTLE CREDIT MODAL -->
      <div class="modal-backdrop" *ngIf="selectedCustomerForSettlement()">
        <div class="modal-card animate-scale-up">
          <div class="modal-header">
            <h3 class="modal-title">Receive Customer Outstanding</h3>
            <button class="modal-close" (click)="selectedCustomerForSettlement.set(null)">✕</button>
          </div>
          <div class="modal-body">
            <div class="settle-banner">
              <span>Current Outstanding Due:</span>
              <strong class="text-amber text-xl">₹{{ selectedCustomerForSettlement()?.currentOutstanding | number:'1.2-2' }}</strong>
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Payment Amount Received (₹) *</label>
              <input type="number" class="form-input" [(ngModel)]="settleAmount" />
            </div>

            <div class="form-group mt-2">
              <label class="form-label">Payment Mode</label>
              <select class="form-select" [(ngModel)]="settlePaymentMode">
                <option value="Cash">Cash</option>
                <option value="UPI">UPI / QR Code</option>
                <option value="Bank Transfer">Bank Transfer / Cheque</option>
              </select>
            </div>

            <div class="form-group mt-2">
              <label class="form-label">Receipt Remarks (Optional)</label>
              <input type="text" class="form-input" [(ngModel)]="settleNotes" placeholder="e.g. Cleared Diwali shopping balance" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="selectedCustomerForSettlement.set(null)">Cancel</button>
            <button class="btn btn-primary" (click)="submitSettleCredit()" [disabled]="settleAmount <= 0">
              <span>Confirm Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .customers-page { padding: 24px; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; gap: 16px; }
    .brand-pill { display: inline-flex; align-items: center; gap: 8px; background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.25); color: #38bdf8; padding: 4px 12px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; }
    .pill-dot { width: 6px; height: 6px; background: #38bdf8; border-radius: 50%; }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #f8fafc; margin: 0; }
    .page-subtitle { color: #94a3b8; font-size: 0.88rem; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 12px; }

    .kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .kpi-card { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); }
    .kpi-icon-wrap { width: 48px; height: 48px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; }
    .bg-blue { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .bg-amber { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
    .bg-emerald { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .kpi-label { font-size: 0.75rem; color: #94a3b8; }
    .kpi-value { font-size: 1.4rem; font-weight: 800; line-height: 1.2; margin: 2px 0; }
    .kpi-sub { font-size: 0.72rem; color: #64748b; }

    .filter-toolbar { padding: 12px 18px; border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 20px; }
    .search-wrap { position: relative; max-width: 440px; }
    .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 0.9rem; opacity: 0.6; }
    .search-input { width: 100%; padding-left: 36px; height: 38px; background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: #fff; }

    .table-card { border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); overflow: hidden; }
    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    .data-table th { padding: 12px 16px; background: rgba(15, 23, 42, 0.5); color: #94a3b8; font-weight: 600; text-align: left; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); vertical-align: middle; }

    .badge-due { padding: 3px 8px; border-radius: 6px; font-size: 0.8rem; }
    .badge-due.has-due { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
    .badge-due.zero-due { background: rgba(255, 255, 255, 0.05); color: #64748b; }
    .badge-visits { background: rgba(56, 189, 248, 0.15); color: #38bdf8; padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 0.75rem; }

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

    .settle-banner { background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 8px; padding: 12px; display: flex; justify-content: space-between; align-items: center; }

    .empty-state { padding: 48px; text-align: center; color: #64748b; }
    .empty-icon { font-size: 3rem; margin-bottom: 8px; display: block; }
    .loading-state { padding: 60px; text-align: center; color: #94a3b8; }
  `]
})
export class ClothCustomersComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);

  customers = signal<ClothCustomer[]>([]);
  isLoading = signal(false);
  searchTerm = '';

  // Modals
  showCreateModal = signal(false);
  newCustomer: CreateClothCustomerRequest = {
    customerName: '',
    phone: '',
    creditLimit: 5000
  };

  selectedCustomerForSettlement = signal<ClothCustomer | null>(null);
  settleAmount = 0;
  settlePaymentMode = 'Cash';
  settleNotes = '';

  // Computed
  totalOutstanding = signal(0);
  totalSpent = signal(0);
  debtorsCount = signal(0);

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.isLoading.set(true);
    this.clothHubService.getCustomers(this.searchTerm.trim() || undefined).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) {
          this.customers.set(res.data);
          this.recalcStats();
        }
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  recalcStats(): void {
    const list = this.customers();
    this.totalOutstanding.set(list.reduce((acc, c) => acc + c.currentOutstanding, 0));
    this.totalSpent.set(list.reduce((acc, c) => acc + c.totalSpentAmount, 0));
    this.debtorsCount.set(list.filter(c => c.currentOutstanding > 0).length);
  }

  openCreateModal(): void {
    this.newCustomer = { customerName: '', phone: '', creditLimit: 5000 };
    this.showCreateModal.set(true);
  }

  submitCreateCustomer(): void {
    if (!this.newCustomer.customerName.trim()) return;

    this.clothHubService.createCustomer(this.newCustomer).subscribe({
      next: (res) => {
        this.showCreateModal.set(false);
        this.notify.success(`Customer ${res.data?.customerName} registered!`);
        this.loadCustomers();
      },
      error: () => {
        this.notify.error('Failed to create customer profile.');
      }
    });
  }

  openSettleModal(c: ClothCustomer): void {
    this.selectedCustomerForSettlement.set(c);
    this.settleAmount = c.currentOutstanding;
    this.settlePaymentMode = 'Cash';
    this.settleNotes = '';
  }

  submitSettleCredit(): void {
    const cust = this.selectedCustomerForSettlement();
    if (!cust || this.settleAmount <= 0) return;

    const req: SettleCustomerCreditRequest = {
      customerId: cust.id,
      paymentAmount: this.settleAmount,
      paymentMode: this.settlePaymentMode,
      notes: this.settleNotes || undefined
    };

    this.clothHubService.settleCustomerCredit(req).subscribe({
      next: (res) => {
        this.selectedCustomerForSettlement.set(null);
        this.notify.success(`Received ₹${this.settleAmount} from ${cust.customerName}!`);
        this.loadCustomers();
      },
      error: (err) => {
        this.notify.error(err.error?.message || 'Failed to record settlement.');
      }
    });
  }
}
