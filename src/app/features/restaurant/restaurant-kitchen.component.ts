import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RestaurantService, KitchenStatus } from '../../core/services/restaurant.service';

@Component({
  selector: 'app-restaurant-kitchen',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Kitchen Display Screen (KDS)</h1>
          <p class="shop-subtitle">Live KOT orders for the kitchen—update status as dishes are prepared and served.</p>
        </div>
      </div>

      @if (activeKitchenOrders().length === 0) {
        <div class="empty-box">No active kitchen orders right now. Orders sent from POS / Tables appear here.</div>
      } @else {
        <div class="kds-grid">
          @for (ord of activeKitchenOrders(); track ord.id) {
            <div class="kds-card" [class]="'status-' + ord.kitchenStatus">
              <div class="kds-head">
                <div>
                  <div class="kds-no">{{ ord.orderNo }}</div>
                  <div class="kds-type">
                    {{ ord.orderType === 'dine-in' ? 'Table ' + ord.tableNo : (ord.orderType | uppercase) }}
                    &bull; {{ ord.createdAt }}
                  </div>
                </div>
                <span class="kds-badge">{{ ord.kitchenStatus | uppercase }}</span>
              </div>

              <ul class="kds-items">
                @for (it of ord.items; track it.menuItemId) {
                  <li>
                    <span class="kds-qty">{{ it.qty }}x</span>
                    <span>{{ it.name }}</span>
                  </li>
                }
              </ul>

              <div class="kds-actions">
                @if (ord.kitchenStatus === 'pending') {
                  <button (click)="setStatus(ord.id, 'preparing')" class="btn-prep">Start Preparing</button>
                }
                @if (ord.kitchenStatus === 'preparing') {
                  <button (click)="setStatus(ord.id, 'ready')" class="btn-ready">Mark Ready</button>
                }
                @if (ord.kitchenStatus === 'ready') {
                  <button (click)="setStatus(ord.id, 'served')" class="btn-served">Mark Served</button>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .empty-box { background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px; padding: 3rem; text-align: center; color: #64748b; }

    .kds-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 1rem; }
    .kds-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.15rem; display: flex; flex-direction: column; gap: 0.85rem; border-top: 4px solid #f59e0b; }
    .status-preparing { border-top-color: #2563eb; }
    .status-ready { border-top-color: #16a34a; }
    .kds-head { display: flex; justify-content: space-between; align-items: flex-start; }
    .kds-no { font-weight: 800; font-size: 1.05rem; color: #0f172a; }
    .kds-type { font-size: 0.8rem; color: #64748b; }
    .kds-badge { font-size: 0.7rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: 999px; background: #fef3c7; color: #b45309; }
    .status-preparing .kds-badge { background: #dbeafe; color: #1d4ed8; }
    .status-ready .kds-badge { background: #dcfce7; color: #15803d; }

    .kds-items { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.4rem; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9; padding: 0.65rem 0; font-size: 0.9rem; }
    .kds-items li { display: flex; gap: 0.5rem; }
    .kds-qty { font-weight: 700; color: #ea580c; }

    .kds-actions { margin-top: auto; }
    .kds-actions button { width: 100%; padding: 0.65rem; border-radius: 8px; border: none; color: #fff; font-weight: 700; cursor: pointer; }
    .btn-prep { background: #2563eb; }
    .btn-ready { background: #16a34a; }
    .btn-served { background: #475569; }
  `]
})
export class RestaurantKitchenComponent {
  private rest = inject(RestaurantService);

  activeKitchenOrders = computed(() =>
    this.rest.openOrders().filter(o => o.kitchenStatus !== 'served')
  );

  setStatus(orderId: string, status: KitchenStatus): void {
    this.rest.updateKitchenStatus(orderId, status);
  }
}
