import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SalesService } from '../../core/services/sales.service';
import { PurchasesService } from '../../core/services/purchases.service';
import { ApiService } from '../../core/services/api.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-shop-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Shop Reports</h1>
          <p class="shop-subtitle">Select your filters, click Search to view data, send WhatsApp due reminders, or download Excel.</p>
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
        <button (click)="activeTab.set('refund')" [class.tab-active]="activeTab() === 'refund'" class="tab-btn">
          ↩ Refund Report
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
              <button (click)="showAllPendingCustomers()" class="btn-pending-all">🔔 All Pending Customers</button>
              <button (click)="clearPaymentFilters()" class="btn-shop-outline">Reset</button>
              @if (paySearched()) {
                <button (click)="downloadPaymentExcel()" class="btn-excel">⬇ Download Excel</button>
              }
            </div>
          </div>

          @if (!paySearched()) {
            <div class="prompt-box">Select filters above and click <strong>Search</strong>, or click <strong>All Pending Customers</strong> to see all due payments.</div>
          } @else {
            <div class="mini-totals">
              <span>Records: <strong>{{ filteredPayments().length }}</strong></span>
              <span>Total Bill Amount: <strong>₹{{ paymentBillTotal().toLocaleString('en-IN') }}</strong></span>
              <span>Total Paid: <strong class="text-green">₹{{ paymentPaidTotal().toLocaleString('en-IN') }}</strong></span>
              <span>Total Due: <strong class="text-rose">₹{{ paymentDueTotal().toLocaleString('en-IN') }}</strong></span>
              @if (duePaymentsCount() > 0) {
                <button (click)="openBulkQueue()" class="btn-wa-bulk">📲 Send WhatsApp to All Pending ({{ duePaymentsCount() }})</button>
              }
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
                    <th class="text-right">Reminder</th>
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
                      <td class="text-right">
                        @if (inv.balanceAmount > 0) {
                          <div class="row-actions-inline">
                            <button (click)="openReceiveModal(inv)" class="btn-recv-mini" title="Receive Full or Partial Payment">
                              💰 Receive
                            </button>
                            <button (click)="sendWhatsAppReminder(inv)" class="btn-wa-mini" title="Send Due Payment Reminder on WhatsApp">
                              📱 WhatsApp
                            </button>
                          </div>
                        } @else {
                          <span class="text-muted">-</span>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="8" class="empty-cell">No customer payment records match your filter.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- 4. REFUND REPORT -->
      @if (activeTab() === 'refund') {
        <div class="shop-card">
          <div class="filter-row">
            <div class="filter-field">
              <label>From Date</label>
              <input type="date" [(ngModel)]="refFromInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>To Date</label>
              <input type="date" [(ngModel)]="refToInput" class="shop-input" />
            </div>
            <div class="filter-field">
              <label>Customer Name Search</label>
              <input
                type="text"
                [(ngModel)]="refCustomerInput"
                placeholder="Type customer name..."
                class="shop-input" />
            </div>
            <div class="filter-actions">
              <button (click)="searchRefund()" class="btn-search">🔍 Search</button>
              <button (click)="clearRefundFilters()" class="btn-shop-outline">Reset</button>
              @if (refSearched()) {
                <button (click)="downloadRefundExcel()" class="btn-excel">⬇ Download Excel</button>
              }
            </div>
          </div>

          @if (!refSearched()) {
            <div class="prompt-box">Select filters above and click <strong>Search</strong> to show Refund Report data.</div>
          } @else {
            <div class="mini-totals">
              <span>Total Refunds: <strong>{{ filteredRefunds().length }}</strong></span>
              <span>Total Money Refunded: <strong class="text-rose">₹{{ totalRefunded().toLocaleString('en-IN') }}</strong></span>
            </div>

            <div class="table-wrap">
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Return No</th>
                    <th>Date</th>
                    <th>Bill No</th>
                    <th>Customer</th>
                    <th>Returned Item</th>
                    <th>Reason</th>
                    <th class="text-right">Refunded Amount</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of filteredRefunds(); track r.id) {
                    <tr>
                      <td class="font-semibold">{{ r.returnNo }}</td>
                      <td>{{ r.date }}</td>
                      <td>{{ r.billNo }}</td>
                      <td class="font-medium">{{ r.customerName }}</td>
                      <td>{{ r.returnedProductName }} ({{ r.returnedQty }})</td>
                      <td class="text-muted">{{ r.reason }}</td>
                      <td class="text-right text-rose font-semibold">
                        ₹{{ Math.abs(r.netDifference).toLocaleString('en-IN') }}
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7" class="empty-cell">No refunds match your filter.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- 5. STOCK SUMMARY -->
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

      <!-- Receive / Partial Payment Modal -->
      @if (receiveInv()) {
        <div class="modal-backdrop" (click)="closeReceiveModal()">
          <div class="modal-box" style="max-width: 440px;" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <h3>Receive Payment (Jama)</h3>
              <button (click)="closeReceiveModal()" class="close-btn">&times;</button>
            </div>
            <div class="modal-body">
              <div class="pay-info-box">
                <div><strong>Customer:</strong> {{ receiveInv()!.customerName || 'Walk-in' }}</div>
                <div><strong>Bill No:</strong> {{ receiveInv()!.invoiceNumber }}</div>
                <div><strong>Remaining Due:</strong> <span class="text-rose font-semibold">₹{{ (receiveInv()!.balanceAmount || 0).toLocaleString('en-IN') }}</span></div>
              </div>

              <div class="filter-field">
                <label>Amount Received Now (₹) *</label>
                <input type="number" min="1" [max]="receiveInv()!.balanceAmount" [(ngModel)]="receiveForm.amount" class="shop-input" />
              </div>

              <div class="filter-field">
                <label>Payment Mode</label>
                <div class="pay-modes">
                  <button type="button" (click)="receiveForm.method = 1" [class.pay-active]="receiveForm.method === 1" class="pay-btn">Cash</button>
                  <button type="button" (click)="receiveForm.method = 3" [class.pay-active]="receiveForm.method === 3" class="pay-btn">UPI / Card</button>
                  <button type="button" (click)="receiveForm.method = 2" [class.pay-active]="receiveForm.method === 2" class="pay-btn">Bank</button>
                </div>
              </div>

              <div class="filter-field">
                <label>Date</label>
                <input type="date" [(ngModel)]="receiveForm.date" class="shop-input" />
              </div>

              <div class="filter-field">
                <label>Note (Optional)</label>
                <input type="text" [(ngModel)]="receiveForm.notes" placeholder="e.g. Part payment received" class="shop-input" />
              </div>

              <div class="new-due-preview">
                <span>New Remaining Due:</span>
                <strong>₹{{ Math.max(0, (receiveInv()!.balanceAmount || 0) - (receiveForm.amount || 0)).toLocaleString('en-IN') }}</strong>
              </div>
            </div>
            <div class="modal-foot" style="gap: 0.5rem;">
              <button (click)="closeReceiveModal()" class="btn-shop-outline">Cancel</button>
              <button (click)="submitReceive()" [disabled]="savingReceive()" class="btn-search">
                {{ savingReceive() ? 'Saving...' : 'Save Payment' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Pending Reminders Queue Modal -->
      @if (showBulkModal()) {
        <div class="modal-backdrop" (click)="closeBulkQueue()">
          <div class="modal-box" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <h3>Send WhatsApp to All Pending ({{ duePaymentsList().length }})</h3>
              <button (click)="closeBulkQueue()" class="close-btn">&times;</button>
            </div>
            <div class="modal-body">
              <p class="queue-hint">Click <strong>Send</strong> for each customer to open WhatsApp with their bill date, products &amp; due amount pre-filled:</p>
              <div class="queue-list">
                @for (inv of duePaymentsList(); track inv.id) {
                  <div class="queue-item">
                    <div>
                      <div class="font-semibold">{{ inv.customerName || 'Walk-in' }} ({{ inv.invoiceNumber }})</div>
                      <div class="queue-sub">Date: {{ inv.invoiceDate | date:'dd MMM yyyy' }} &bull; Due: <strong class="text-rose">₹{{ (inv.balanceAmount || 0).toLocaleString('en-IN') }}</strong></div>
                    </div>
                    <button (click)="sendQueueItem(inv)" class="btn-wa-mini" [class.btn-wa-sent]="sentIds().has(inv.id)">
                      {{ sentIds().has(inv.id) ? '✓ Sent' : '📱 Send' }}
                    </button>
                  </div>
                }
              </div>
            </div>
            <div class="modal-foot">
              <button (click)="closeBulkQueue()" class="btn-shop-outline">Close</button>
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
    .btn-shop-outline { background: #fff; color: #0f172a; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: 1px solid #cbd5e1; cursor: pointer; }
    .btn-shop-outline:hover { background: #f8fafc; }

    .tab-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; background: #fff; padding: 0.5rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .tab-btn { padding: 0.6rem 1.05rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-btn:hover { background: #f1f5f9; color: #0f172a; }
    .tab-active { background: #eff6ff !important; color: #1d4ed8 !important; }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; }
    .filter-row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; background: #f8fafc; padding: 0.9rem; border-radius: 10px; border: 1px solid #e2e8f0; }
    .filter-field { display: flex; flex-direction: column; gap: 0.3rem; min-width: 155px; flex: 1; }
    .filter-field label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .shop-input { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .shop-input:focus { border-color: #2563eb; }
    .filter-actions { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }

    .btn-search { background: #2563eb; color: #fff; padding: 0.58rem 1.15rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: none; cursor: pointer; white-space: nowrap; }
    .btn-search:hover { background: #1d4ed8; }
    .btn-pending-all { background: #dc2626; color: #fff; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: none; cursor: pointer; white-space: nowrap; }
    .btn-pending-all:hover { background: #b91c1c; }
    .btn-excel { background: #15803d; color: #fff; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 600; font-size: 0.875rem; border: none; cursor: pointer; white-space: nowrap; }
    .btn-excel:hover { background: #166534; }
    .btn-wa-bulk { margin-left: auto; background: #16a34a; color: #fff; padding: 0.42rem 0.9rem; border-radius: 8px; font-weight: 600; font-size: 0.82rem; border: none; cursor: pointer; }
    .btn-wa-bulk:hover { background: #15803d; }
    .btn-wa-mini { background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 0.32rem 0.7rem; border-radius: 7px; font-weight: 600; font-size: 0.8rem; cursor: pointer; white-space: nowrap; }
    .btn-wa-mini:hover { background: #bbf7d0; }
    .btn-wa-sent { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
    .row-actions-inline { display: inline-flex; gap: 0.4rem; }
    .btn-recv-mini { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 0.32rem 0.7rem; border-radius: 7px; font-weight: 600; font-size: 0.8rem; cursor: pointer; white-space: nowrap; }
    .btn-recv-mini:hover { background: #dbeafe; }
    .pay-info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem 0.9rem; font-size: 0.85rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .pay-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.45rem; }
    .pay-btn { padding: 0.5rem 0.4rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; font-size: 0.8rem; color: #475569; cursor: pointer; }
    .pay-active { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }
    .new-due-preview { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; padding: 0.6rem 0.85rem; border-radius: 8px; font-size: 0.875rem; display: flex; justify-content: space-between; }

    .prompt-box { text-align: center; padding: 2.25rem 1rem; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; color: #475569; font-size: 0.925rem; }

    .mini-totals { display: flex; flex-wrap: wrap; align-items: center; gap: 1.25rem; font-size: 0.9rem; color: #334155; padding: 0.25rem; }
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

    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 560px; max-height: 85vh; display: flex; flex-direction: column; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.25); overflow: hidden; }
    .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; }
    .modal-head h3 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
    .close-btn { background: none; border: none; font-size: 1.5rem; color: #64748b; cursor: pointer; line-height: 1; }
    .modal-body { padding: 1rem 1.25rem; overflow-y: auto; display: flex; flex-direction: column; gap: 0.75rem; }
    .queue-hint { margin: 0; font-size: 0.85rem; color: #475569; }
    .queue-list { display: flex; flex-direction: column; gap: 0.55rem; }
    .queue-item { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.75rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; }
    .queue-sub { font-size: 0.8rem; color: #64748b; margin-top: 0.15rem; }
    .modal-foot { padding: 0.85rem 1.25rem; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; background: #f8fafc; }
  `]
})
export class ShopReportsComponent implements OnInit {
  protected readonly Math = Math;
  private salesService = inject(SalesService);
  private purchasesService = inject(PurchasesService);
  private api = inject(ApiService);
  private dashboardService = inject(DashboardService);
  private notify = inject(NotificationService);

  activeTab = signal<'purchase' | 'sales' | 'payment' | 'refund' | 'stock'>('purchase');
  shopName = signal('Our Shop');
  showBulkModal = signal(false);
  sentIds = signal<Set<string>>(new Set());
  receiveInv = signal<any | null>(null);
  savingReceive = signal(false);
  receiveForm = {
    amount: 0,
    method: 1,
    date: new Date().toLocaleDateString('en-CA'),
    notes: ''
  };

  purchases = signal<any[]>([]);
  sales = signal<any[]>([]);
  suppliers = signal<any[]>([]);
  customers = signal<any[]>([]);
  products = signal<any[]>([]);
  returns = signal<any[]>(this.loadReturns());

  private readonly todayStr = new Date().toLocaleDateString('en-CA');

  // Purchase filter inputs & applied state
  purFromInput = this.todayStr;
  purToInput = this.todayStr;
  purSupplierInput = '';
  purSearched = signal(false);
  purFrom = signal(this.todayStr);
  purTo = signal(this.todayStr);
  purSupplierId = signal('');

  // Sales filter inputs & applied state
  salFromInput = this.todayStr;
  salToInput = this.todayStr;
  salCustomerInput = '';
  salSearched = signal(false);
  salFrom = signal(this.todayStr);
  salTo = signal(this.todayStr);
  salCustomerId = signal('');

  // Customer Payment filter inputs & applied state
  payFromInput = this.todayStr;
  payToInput = this.todayStr;
  payCustomerInput = '';
  payStatusInput: 'all' | 'clear' | 'due' = 'all';
  paySearched = signal(false);
  payFrom = signal(this.todayStr);
  payTo = signal(this.todayStr);
  payCustomerSearch = signal('');
  payStatus = signal<'all' | 'clear' | 'due'>('all');

  // Refund filter inputs & applied state
  refFromInput = this.todayStr;
  refToInput = this.todayStr;
  refCustomerInput = '';
  refSearched = signal(false);
  refFrom = signal(this.todayStr);
  refTo = signal(this.todayStr);
  refCustomerSearch = signal('');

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
  duePaymentsList = computed(() => this.filteredPayments().filter(i => (i.balanceAmount || 0) > 0));
  duePaymentsCount = computed(() => this.duePaymentsList().length);

  filteredRefunds = computed(() => {
    if (!this.refSearched()) return [];
    const from = this.refFrom();
    const to = this.refTo();
    const q = this.refCustomerSearch().trim().toLowerCase();
    return this.returns().filter(r => {
      if ((r.netDifference || 0) >= 0) return false;
      const d = (r.date || '').slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (q && !(r.customerName || 'Walk-in').toLowerCase().includes(q)) return false;
      return true;
    });
  });

  totalRefunded = computed(() =>
    this.filteredRefunds().reduce((s, r) => s + Math.abs(r.netDifference || 0), 0)
  );

  stockValue = computed(() =>
    this.products().reduce((s, p) => s + (p.totalStockQuantity || 0) * (p.purchasePrice || 0), 0)
  );

  ngOnInit(): void {
    this.dashboardService.getBusinessProfile().subscribe({
      next: (res) => {
        if (res.data?.name) this.shopName.set(res.data.name);
      },
      error: () => {}
    });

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
    this.purFromInput = this.todayStr;
    this.purToInput = this.todayStr;
    this.purSupplierInput = '';
    this.purFrom.set(this.todayStr);
    this.purTo.set(this.todayStr);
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
    this.salFromInput = this.todayStr;
    this.salToInput = this.todayStr;
    this.salCustomerInput = '';
    this.salFrom.set(this.todayStr);
    this.salTo.set(this.todayStr);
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

  showAllPendingCustomers(): void {
    this.payFromInput = '';
    this.payToInput = '';
    this.payCustomerInput = '';
    this.payStatusInput = 'due';
    this.payFrom.set('');
    this.payTo.set('');
    this.payCustomerSearch.set('');
    this.payStatus.set('due');
    this.paySearched.set(true);
  }

  clearPaymentFilters(): void {
    this.payFromInput = this.todayStr;
    this.payToInput = this.todayStr;
    this.payCustomerInput = '';
    this.payStatusInput = 'all';
    this.payFrom.set(this.todayStr);
    this.payTo.set(this.todayStr);
    this.payCustomerSearch.set('');
    this.payStatus.set('all');
    this.paySearched.set(false);
  }

  sendWhatsAppReminder(inv: any): void {
    if (inv.items && inv.items.length > 0) {
      this.openWhatsAppForInvoice(inv);
      return;
    }
    this.salesService.getInvoiceById(inv.id).subscribe({
      next: (res) => this.openWhatsAppForInvoice(res.data || inv),
      error: () => this.openWhatsAppForInvoice(inv)
    });
  }

  private openWhatsAppForInvoice(inv: any): void {
    const customer = this.customers().find(c => c.id === inv.customerId);
    const rawPhone = (customer?.phone || '').replace(/\D/g, '');
    const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;

    const billDate = (inv.invoiceDate || '').slice(0, 10);
    const itemsText = (inv.items || []).length > 0
      ? (inv.items as any[]).map(it => `- ${it.productName || 'Item'} (Qty: ${it.quantity}) - ₹${(it.totalAmount ?? (it.quantity * it.unitPrice)).toLocaleString('en-IN')}`).join('\n')
      : '- As per bill';

    const message =
      `Hello ${inv.customerName || 'Customer'},\n` +
      `Payment Reminder from *${this.shopName()}*\n\n` +
      `Bill No: *${inv.invoiceNumber}*\n` +
      `Date: *${billDate}*\n` +
      `Products:\n${itemsText}\n\n` +
      `Total Bill: ₹${(inv.totalAmount || 0).toLocaleString('en-IN')}\n` +
      `Paid: ₹${(inv.paidAmount || 0).toLocaleString('en-IN')}\n` +
      `*Due Amount: ₹${(inv.balanceAmount || 0).toLocaleString('en-IN')}*\n\n` +
      `Please clear your pending payment at your earliest convenience. Thank you!`;

    if (!waPhone) {
      this.notify.info('No Phone Saved', 'Customer phone not found—WhatsApp will open so you can select the contact.');
    }

    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, '_blank');
  }

  openReceiveModal(inv: any): void {
    this.receiveInv.set(inv);
    this.receiveForm = {
      amount: Number(inv.balanceAmount || 0),
      method: 1,
      date: this.todayStr,
      notes: ''
    };
  }

  closeReceiveModal(): void {
    this.receiveInv.set(null);
  }

  submitReceive(): void {
    const inv = this.receiveInv();
    if (!inv) return;
    const amt = Number(this.receiveForm.amount || 0);
    if (amt <= 0 || amt > inv.balanceAmount) {
      this.notify.warning('Invalid Amount', `Enter an amount between ₹1 and ₹${inv.balanceAmount}.`);
      return;
    }

    this.savingReceive.set(true);
    this.salesService.recordPayment({
      salesInvoiceId: inv.id,
      amount: amt,
      method: this.receiveForm.method,
      paymentDate: this.receiveForm.date,
      notes: this.receiveForm.notes || 'Partial Payment Received'
    }).subscribe({
      next: () => {
        this.savingReceive.set(false);
        this.receiveInv.set(null);
        this.notify.success('Payment Saved', `₹${amt.toLocaleString('en-IN')} received for ${inv.invoiceNumber}.`);
        this.salesService.getInvoices(undefined, undefined, 1, 500).subscribe({
          next: (res) => {
            if (res.data?.items) this.sales.set(res.data.items);
          }
        });
      },
      error: (err) => {
        this.savingReceive.set(false);
        this.notify.error('Failed', err?.error?.message || 'Could not record payment.');
      }
    });
  }

  openBulkQueue(): void {
    this.sentIds.set(new Set());
    this.showBulkModal.set(true);
  }

  closeBulkQueue(): void {
    this.showBulkModal.set(false);
  }

  sendQueueItem(inv: any): void {
    const next = new Set(this.sentIds());
    next.add(inv.id);
    this.sentIds.set(next);
    this.sendWhatsAppReminder(inv);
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

  private loadReturns(): any[] {
    try {
      const raw = localStorage.getItem('shop_returns_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  searchRefund(): void {
    this.returns.set(this.loadReturns());
    this.refFrom.set(this.refFromInput);
    this.refTo.set(this.refToInput);
    this.refCustomerSearch.set(this.refCustomerInput);
    this.refSearched.set(true);
  }

  clearRefundFilters(): void {
    this.refFromInput = this.todayStr;
    this.refToInput = this.todayStr;
    this.refCustomerInput = '';
    this.refFrom.set(this.todayStr);
    this.refTo.set(this.todayStr);
    this.refCustomerSearch.set('');
    this.refSearched.set(false);
  }

  downloadRefundExcel(): void {
    const headers = ['Return No', 'Date', 'Bill No', 'Customer', 'Returned Item', 'Qty', 'Reason', 'Refunded Amount'];
    const rows = this.filteredRefunds().map(r => [
      r.returnNo,
      r.date,
      r.billNo,
      r.customerName,
      r.returnedProductName,
      r.returnedQty,
      r.reason,
      Math.abs(r.netDifference || 0)
    ]);
    this.exportCsv('Refund_Report.csv', headers, rows);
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
