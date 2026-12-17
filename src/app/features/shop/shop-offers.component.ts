import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SalesService } from '../../core/services/sales.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { NotificationService } from '../../core/services/notification.service';

interface ShopOffer {
  id: string;
  title: string;
  details: string;
  validTill?: string;
  createdAt: string;
}

@Component({
  selector: 'app-shop-offers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Shop Offers &amp; WhatsApp</h1>
          <p class="shop-subtitle">Create an offer from your side and send it to all your customers on WhatsApp.</p>
        </div>
      </div>

      <div class="offers-grid">
        <!-- Left: Create Offer & Saved Offers -->
        <div class="left-col">
          <div class="shop-card">
            <h3 class="card-title">+ Create New Offer</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Offer Title *</label>
                <input
                  type="text"
                  [(ngModel)]="offerTitle"
                  placeholder="e.g. Weekend Special 20% OFF"
                  class="shop-input" />
              </div>

              <div class="form-group">
                <label>Offer Details / Message *</label>
                <textarea
                  rows="4"
                  [(ngModel)]="offerDetails"
                  placeholder="e.g. Flat 20% discount on all items this Saturday & Sunday. Visit our shop today!"
                  class="shop-input"></textarea>
              </div>

              <div class="form-group">
                <label>Valid Till (Optional)</label>
                <input type="date" [(ngModel)]="offerValidTill" class="shop-input" />
              </div>

              <button type="button" (click)="saveOffer()" class="btn-shop-primary">
                Save Offer
              </button>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Saved Offers ({{ offers().length }})</h3>
            @if (offers().length === 0) {
              <p class="empty-msg">No saved offers yet. Type your offer above and click Save Offer.</p>
            } @else {
              <div class="saved-list">
                @for (o of offers(); track o.id) {
                  <div class="saved-item" [class.saved-active]="selectedOfferId() === o.id">
                    <div class="saved-info" (click)="useOffer(o)">
                      <div class="font-semibold">{{ o.title }}</div>
                      <div class="saved-sub">{{ o.details }}</div>
                      @if (o.validTill) {
                        <div class="saved-date">Valid till: {{ o.validTill }}</div>
                      }
                    </div>
                    <div class="saved-actions">
                      <button type="button" (click)="useOffer(o)" class="btn-use">Use</button>
                      <button type="button" (click)="deleteOffer(o.id)" class="btn-del">&times;</button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Right: Preview & Send to All Customers -->
        <div class="shop-card">
          <h3 class="card-title">Send Offer to All Customers</h3>

          <!-- Live Message Preview -->
          <div class="preview-box">
            <div class="preview-label">WhatsApp Message Preview:</div>
            <pre class="preview-text">{{ buildMessage('Customer Name') }}</pre>
          </div>

          <!-- Filter & Send Next -->
          <div class="send-toolbar">
            <input
              type="text"
              [(ngModel)]="customerSearch"
              (ngModelChange)="searchSignal.set($event)"
              placeholder="Search customer..."
              class="shop-input search-box" />

            <label class="phone-toggle">
              <input type="checkbox" [ngModel]="onlyWithPhone()" (ngModelChange)="onlyWithPhone.set($event)" />
              <span>With Phone Only</span>
            </label>

            <button
              type="button"
              (click)="copyOfferMessage()"
              [disabled]="!canSend()"
              class="btn-copy-msg"
              title="Copy message to paste in WhatsApp Broadcast List">
              📋 Copy Message
            </button>

            <button
              type="button"
              (click)="sendAllCustomers()"
              [disabled]="!canSend() || pendingCount() === 0"
              class="btn-wa-all"
              title="Open WhatsApp for all remaining customers (allow pop-ups if browser asks)">
              📲 Send All ({{ pendingCount() }})
            </button>

            <button
              type="button"
              (click)="sendNext()"
              [disabled]="!canSend() || pendingCount() === 0"
              class="btn-wa-next">
              @if (nextCustomer(); as nextC) {
                <span>Next: {{ nextC.name }} ({{ sentIds().size + 1 }}/{{ filteredCustomers().length }})</span>
              } @else {
                <span>✓ All Sent ({{ sentIds().size }}/{{ filteredCustomers().length }})</span>
              }
            </button>

            @if (sentIds().size > 0) {
              <button type="button" (click)="resetSent()" class="btn-reset-sent">Reset</button>
            }
          </div>

          <!-- Customers Table -->
          <div class="table-wrap">
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Mobile Number</th>
                  <th class="text-right">WhatsApp</th>
                </tr>
              </thead>
              <tbody>
                @for (c of filteredCustomers(); track c.id) {
                  <tr>
                    <td class="font-semibold">{{ c.name }}</td>
                    <td>{{ c.phone || 'No phone' }}</td>
                    <td class="text-right">
                      <button
                        type="button"
                        (click)="sendToCustomer(c)"
                        [disabled]="!canSend()"
                        class="btn-wa-mini"
                        [class.btn-wa-sent]="sentIds().has(c.id)">
                        {{ sentIds().has(c.id) ? '✓ Sent' : '📱 Send' }}
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="3" class="empty-cell">No customers found.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }

    .offers-grid { display: grid; grid-template-columns: 390px 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 920px) { .offers-grid { grid-template-columns: 1fr; } }
    .left-col { display: flex; flex-direction: column; gap: 1.25rem; }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 0.9rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0; }
    .form-stack { display: flex; flex-direction: column; gap: 0.85rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
    .form-group label { font-size: 0.82rem; font-weight: 600; color: #334155; }
    .shop-input { width: 100%; padding: 0.58rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; font-family: inherit; }
    .shop-input:focus { border-color: #2563eb; }
    .btn-shop-primary { background: #2563eb; color: #fff; padding: 0.7rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; border: none; cursor: pointer; }
    .btn-shop-primary:hover { background: #1d4ed8; }

    .empty-msg { color: #64748b; font-size: 0.85rem; margin: 0; }
    .saved-list { display: flex; flex-direction: column; gap: 0.6rem; }
    .saved-item { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.6rem; padding: 0.75rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; }
    .saved-active { border-color: #2563eb; background: #eff6ff; }
    .saved-info { flex: 1; cursor: pointer; }
    .saved-sub { font-size: 0.8rem; color: #475569; margin-top: 0.2rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .saved-date { font-size: 0.75rem; color: #64748b; margin-top: 0.2rem; }
    .saved-actions { display: flex; gap: 0.35rem; align-items: center; }
    .btn-use { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 0.25rem 0.6rem; border-radius: 6px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
    .btn-del { background: none; border: none; color: #dc2626; font-size: 1.2rem; cursor: pointer; line-height: 1; }

    .preview-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 0.85rem 1rem; }
    .preview-label { font-size: 0.78rem; font-weight: 700; color: #15803d; margin-bottom: 0.35rem; }
    .preview-text { margin: 0; font-family: inherit; font-size: 0.85rem; color: #0f172a; white-space: pre-wrap; line-height: 1.45; }

    .send-toolbar { display: flex; gap: 0.65rem; align-items: center; flex-wrap: wrap; }
    .search-box { flex: 1; min-width: 160px; }
    .phone-toggle { display: flex; align-items: center; gap: 0.4rem; font-size: 0.82rem; font-weight: 600; color: #334155; cursor: pointer; white-space: nowrap; }
    .btn-wa-all { background: #16a34a; color: #fff; padding: 0.58rem 1rem; border-radius: 9px; font-weight: 700; font-size: 0.85rem; border: none; cursor: pointer; white-space: nowrap; }
    .btn-wa-all:hover { background: #15803d; }
    .btn-wa-all:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-wa-next { background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 0.55rem 0.9rem; border-radius: 9px; font-weight: 600; font-size: 0.82rem; cursor: pointer; white-space: nowrap; }
    .btn-wa-next:hover { background: #bbf7d0; }
    .btn-wa-next:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-copy-msg { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 0.55rem 0.9rem; border-radius: 9px; font-weight: 600; font-size: 0.82rem; cursor: pointer; white-space: nowrap; }
    .btn-copy-msg:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-reset-sent { background: #fff; color: #475569; border: 1px solid #cbd5e1; padding: 0.55rem 0.8rem; border-radius: 9px; font-weight: 600; font-size: 0.82rem; cursor: pointer; }

    .table-wrap { overflow-x: auto; max-height: 420px; overflow-y: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.68rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .empty-cell { text-align: center; padding: 2rem; color: #64748b; }

    .btn-wa-mini { background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 0.32rem 0.75rem; border-radius: 7px; font-weight: 600; font-size: 0.8rem; cursor: pointer; }
    .btn-wa-mini:hover { background: #bbf7d0; }
    .btn-wa-mini:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-wa-sent { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
  `]
})
export class ShopOffersComponent implements OnInit {
  private readonly STORAGE_KEY = 'shop_offers_list';
  private salesService = inject(SalesService);
  private dashboardService = inject(DashboardService);
  private notify = inject(NotificationService);

  shopName = signal('Our Shop');
  offers = signal<ShopOffer[]>(this.loadSavedOffers());
  selectedOfferId = signal<string | null>(null);
  customers = signal<any[]>([]);

  offerTitle = '';
  offerDetails = '';
  offerValidTill = '';

  customerSearch = '';
  searchSignal = signal('');
  onlyWithPhone = signal(true);
  sentIds = signal<Set<string>>(new Set());

  filteredCustomers = computed(() => {
    const q = this.searchSignal().trim().toLowerCase();
    const withPhone = this.onlyWithPhone();
    return this.customers().filter(c => {
      if (withPhone && !(c.phone || '').trim()) return false;
      if (q && !(c.name || '').toLowerCase().includes(q) && !(c.phone || '').includes(q)) return false;
      return true;
    });
  });

  pendingCount = computed(() =>
    this.filteredCustomers().filter(c => !this.sentIds().has(c.id)).length
  );

  nextCustomer = computed(() =>
    this.filteredCustomers().find(c => !this.sentIds().has(c.id)) || null
  );

  ngOnInit(): void {
    this.dashboardService.getBusinessProfile().subscribe({
      next: (res) => {
        if (res.data?.name) this.shopName.set(res.data.name);
      },
      error: () => {}
    });

    this.salesService.getCustomers(undefined, true, 1, 500).subscribe({
      next: (res) => {
        if (res.data?.items) this.customers.set(res.data.items);
      }
    });
  }

  private loadSavedOffers(): ShopOffer[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private persistOffers(list: ShopOffer[]): void {
    this.offers.set(list);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
  }

  saveOffer(): void {
    if (!this.offerTitle.trim() || !this.offerDetails.trim()) {
      this.notify.warning('Enter Offer', 'Please enter both Offer Title and Offer Details.');
      return;
    }
    const newOffer: ShopOffer = {
      id: Date.now().toString(),
      title: this.offerTitle.trim(),
      details: this.offerDetails.trim(),
      validTill: this.offerValidTill || undefined,
      createdAt: new Date().toISOString()
    };
    this.persistOffers([newOffer, ...this.offers()]);
    this.selectedOfferId.set(newOffer.id);
    this.sentIds.set(new Set());
    this.notify.success('Offer Saved', `"${newOffer.title}" is ready to send on WhatsApp.`);
  }

  useOffer(o: ShopOffer): void {
    this.selectedOfferId.set(o.id);
    this.offerTitle = o.title;
    this.offerDetails = o.details;
    this.offerValidTill = o.validTill || '';
    this.sentIds.set(new Set());
  }

  deleteOffer(id: string): void {
    const next = this.offers().filter(o => o.id !== id);
    this.persistOffers(next);
    if (this.selectedOfferId() === id) this.selectedOfferId.set(null);
  }

  canSend(): boolean {
    return this.offerTitle.trim().length > 0 && this.offerDetails.trim().length > 0;
  }

  buildMessage(customerName: string): string {
    const title = this.offerTitle.trim() || '[Offer Title]';
    const details = this.offerDetails.trim() || '[Offer Details]';
    const validLine = this.offerValidTill ? `\nValid Till: *${this.offerValidTill}*` : '';
    return (
      `Hello ${customerName},\n` +
      `Special Offer from *${this.shopName()}*!\n\n` +
      `*${title}*\n` +
      `${details}${validLine}\n\n` +
      `Visit us soon. Thank you!`
    );
  }

  sendToCustomer(c: any): void {
    if (!this.canSend()) {
      this.notify.warning('Enter Offer', 'Please enter Offer Title and Details first.');
      return;
    }
    const next = new Set(this.sentIds());
    next.add(c.id);
    this.sentIds.set(next);

    const rawPhone = (c.phone || '').replace(/\D/g, '');
    const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const msg = this.buildMessage(c.name || 'Customer');

    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    window.open(url, '_blank');
  }

  sendAllCustomers(): void {
    if (!this.canSend()) {
      this.notify.warning('Enter Offer', 'Please enter Offer Title and Details first.');
      return;
    }
    const remaining = this.filteredCustomers().filter(c => !this.sentIds().has(c.id));
    if (remaining.length === 0) return;

    const updatedSent = new Set(this.sentIds());
    let blocked = false;

    remaining.forEach((c) => {
      updatedSent.add(c.id);
      const rawPhone = (c.phone || '').replace(/\D/g, '');
      const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
      const msg = this.buildMessage(c.name || 'Customer');
      const url = waPhone
        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      const win = window.open(url, '_blank');
      if (!win) blocked = true;
    });

    this.sentIds.set(updatedSent);
    if (blocked) {
      this.notify.warning(
        'Allow Pop-ups',
        'Your browser blocked opening multiple WhatsApp tabs. Click "Always allow pop-ups" in the address bar and try again.'
      );
    } else {
      this.notify.success('Opened WhatsApp', `Opened WhatsApp for ${remaining.length} customers.`);
    }
  }

  sendNext(): void {
    const nextCust = this.nextCustomer();
    if (nextCust) {
      this.sendToCustomer(nextCust);
    }
  }

  resetSent(): void {
    this.sentIds.set(new Set());
  }

  copyOfferMessage(): void {
    if (!this.canSend()) return;
    const msg = this.buildMessage('Customer');
    navigator.clipboard?.writeText(msg).then(
      () => this.notify.success('Copied!', 'Offer message copied—paste it into a WhatsApp Broadcast List.'),
      () => this.notify.error('Copy Failed', 'Please select and copy the preview text manually.')
    );
  }
}
