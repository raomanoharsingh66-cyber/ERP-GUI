import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { RestaurantService } from '../../core/services/restaurant.service';

@Component({
  selector: 'app-restaurant-tables',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Tables &amp; Active Orders</h1>
          <p class="shop-subtitle">Click any table to take an order, send KOT to kitchen, or settle the bill.</p>
        </div>
        <div class="top-btns">
          <a routerLink="/restaurant/pos" [queryParams]="{ type: 'takeaway' }" class="btn-orange">+ Takeaway / Parcel</a>
          <a routerLink="/restaurant/kitchen" class="btn-outline">Kitchen Screen ({{ kitchenPendingCount() }})</a>
        </div>
      </div>

      <!-- Summary Strip -->
      <div class="summary-grid">
        <div class="summary-card card-green">
          <span class="card-label">Free Tables</span>
          <span class="card-value">{{ freeTablesCount() }}</span>
        </div>
        <div class="summary-card card-orange">
          <span class="card-label">Occupied Tables</span>
          <span class="card-value">{{ occupiedTablesCount() }}</span>
        </div>
        <div class="summary-card card-blue">
          <span class="card-label">Today's Sales</span>
          <span class="card-value">₹{{ todaySales().toLocaleString('en-IN') }}</span>
        </div>
        <div class="summary-card card-purple">
          <span class="card-label">Open Takeaway / Delivery</span>
          <span class="card-value">{{ openParcelOrders().length }}</span>
        </div>
      </div>

      <!-- 10-Table Visual Grid -->
      <div class="shop-card">
        <h3 class="card-title">Dine-In Tables</h3>
        <div class="tables-grid">
          @for (t of rest.tableNumbers; track t) {
            @if (rest.getTableOrder(t); as ord) {
              <div class="table-tile occupied" (click)="openTable(t)">
                <div class="tile-top">
                  <span class="tile-num">Table {{ t }}</span>
                  <span class="tile-badge badge-occ">{{ ord.kitchenStatus | uppercase }}</span>
                </div>
                <div class="tile-amount">₹{{ ord.totalAmount.toLocaleString('en-IN') }}</div>
                <div class="tile-meta">{{ ord.items.length }} items &bull; {{ ord.orderNo }}</div>
              </div>
            } @else {
              <div class="table-tile free" (click)="openTable(t)">
                <div class="tile-top">
                  <span class="tile-num">Table {{ t }}</span>
                  <span class="tile-badge badge-free">FREE</span>
                </div>
                <div class="tile-empty">Tap to take order</div>
              </div>
            }
          }
        </div>
      </div>

      <!-- Active Takeaway / Delivery Orders -->
      @if (openParcelOrders().length > 0) {
        <div class="shop-card">
          <h3 class="card-title">Open Takeaway &amp; Delivery Orders</h3>
          <div class="parcel-list">
            @for (ord of openParcelOrders(); track ord.id) {
              <div class="parcel-row" (click)="openOrder(ord.id)">
                <div>
                  <span class="font-semibold">{{ ord.orderNo }}</span>
                  <span class="parcel-tag">{{ ord.orderType | uppercase }}</span>
                  <span class="text-muted"> — {{ ord.customerName || 'Walk-in' }}</span>
                </div>
                <div class="parcel-right">
                  <span class="font-semibold">₹{{ ord.totalAmount.toLocaleString('en-IN') }}</span>
                  <span class="tile-badge badge-occ">{{ ord.kitchenStatus | uppercase }}</span>
                </div>
              </div>
            }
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
    .top-btns { display: flex; gap: 0.65rem; flex-wrap: wrap; }
    .btn-orange { background: #ea580c; color: #fff; padding: 0.65rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; text-decoration: none; }
    .btn-orange:hover { background: #c2410c; }
    .btn-outline { background: #fff; color: #0f172a; padding: 0.65rem 1.1rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid #cbd5e1; }

    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; }
    .summary-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.15rem; display: flex; flex-direction: column; gap: 0.3rem; border-left: 4px solid #2563eb; }
    .card-green { border-left-color: #16a34a; }
    .card-orange { border-left-color: #ea580c; }
    .card-blue { border-left-color: #2563eb; }
    .card-purple { border-left-color: #7c3aed; }
    .card-label { font-size: 0.85rem; color: #64748b; font-weight: 600; }
    .card-value { font-size: 1.65rem; font-weight: 700; color: #0f172a; }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    .tables-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 0.9rem; }
    .table-tile { border-radius: 12px; padding: 1rem; cursor: pointer; transition: all 0.15s; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 0.45rem; min-height: 108px; }
    .table-tile:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(15, 23, 42, 0.08); }
    .table-tile.free { background: #f0fdf4; border-color: #bbf7d0; }
    .table-tile.occupied { background: #fff7ed; border-color: #fed7aa; }
    .tile-top { display: flex; justify-content: space-between; align-items: center; }
    .tile-num { font-weight: 700; font-size: 1rem; color: #0f172a; }
    .tile-badge { font-size: 0.68rem; font-weight: 700; padding: 0.2rem 0.5rem; border-radius: 999px; }
    .badge-free { background: #dcfce7; color: #15803d; }
    .badge-occ { background: #ffedd5; color: #c2410c; }
    .tile-amount { font-size: 1.35rem; font-weight: 800; color: #ea580c; margin-top: 0.25rem; }
    .tile-meta { font-size: 0.78rem; color: #64748b; }
    .tile-empty { font-size: 0.82rem; color: #15803d; margin-top: auto; }

    .parcel-list { display: flex; flex-direction: column; gap: 0.6rem; }
    .parcel-row { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; cursor: pointer; }
    .parcel-row:hover { border-color: #ea580c; }
    .parcel-tag { font-size: 0.72rem; font-weight: 700; background: #e0e7ff; color: #3730a3; padding: 0.15rem 0.45rem; border-radius: 5px; margin-left: 0.4rem; }
    .parcel-right { display: flex; align-items: center; gap: 0.75rem; }
    .font-semibold { font-weight: 600; }
    .text-muted { color: #64748b; font-size: 0.85rem; }
  `]
})
export class RestaurantTablesComponent {
  rest = inject(RestaurantService);
  private router = inject(Router);

  freeTablesCount = computed(() =>
    this.rest.tableNumbers.filter(t => !this.rest.getTableOrder(t)).length
  );

  occupiedTablesCount = computed(() =>
    this.rest.tableNumbers.length - this.freeTablesCount()
  );

  openParcelOrders = computed(() =>
    this.rest.openOrders().filter(o => o.orderType !== 'dine-in')
  );

  kitchenPendingCount = computed(() =>
    this.rest.openOrders().filter(o => o.kitchenStatus !== 'served').length
  );

  todaySales = computed(() => {
    const today = new Date().toLocaleDateString('en-CA');
    return this.rest.paidOrders()
      .filter(o => o.date === today)
      .reduce((s, o) => s + o.totalAmount, 0);
  });

  openTable(tableNo: number): void {
    this.router.navigate(['/restaurant/pos'], { queryParams: { table: tableNo } });
  }

  openOrder(orderId: string): void {
    this.router.navigate(['/restaurant/pos'], { queryParams: { orderId } });
  }
}
