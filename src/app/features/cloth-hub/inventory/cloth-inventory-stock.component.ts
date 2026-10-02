import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothInventorySummary,
  ClothStockMatrix,
  ClothProductDetail,
  MatrixCellVariant
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-inventory-stock',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-inventory-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; INVENTORY INTELLIGENCE</span>
          </div>
          <h1 class="page-title mt-1">Real-Time Apparel Stock Matrix</h1>
          <p class="page-subtitle">Multi-dimensional inventory analysis across brands, categories, size standards, and colour variants.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/inventory/box-pack" class="btn btn-secondary">
            <span>📦 Box & Pack Assortments</span>
          </a>
          <a routerLink="/cloth-hub/inventory/adjustments" class="btn btn-outline-fuchsia">
            <span>⚖️ Physical Stock Audit</span>
          </a>
        </div>
      </div>

      <!-- KPI Summary Strip -->
      <div class="kpi-grid">
        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-blue-subtle">👕</div>
          <div class="kpi-info">
            <span class="kpi-label">Total Garments on Hand</span>
            <span class="kpi-val text-white">{{ summary()?.totalGarmentPieces?.toLocaleString('en-IN') || 0 }} <small class="unit">Pcs</small></span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-purple-subtle">💰</div>
          <div class="kpi-info">
            <span class="kpi-label">Total Stock Valuation</span>
            <span class="kpi-val text-indigo">₹{{ (summary()?.totalInventoryValuation || 0).toLocaleString('en-IN') }}</span>
          </div>
        </div>

        <div class="glass-card kpi-card">
          <div class="kpi-icon-wrap bg-fuchsia-subtle">📦</div>
          <div class="kpi-info">
            <span class="kpi-label">Sealed Box Packs</span>
            <span class="kpi-val text-fuchsia">{{ summary()?.totalBoxPacks || 0 }} <small class="unit">Boxes</small></span>
          </div>
        </div>

        <div class="glass-card kpi-card" [class.border-rose]="(summary()?.lowStockItemsCount || 0) > 0">
          <div class="kpi-icon-wrap bg-rose-subtle">⚠️</div>
          <div class="kpi-info">
            <span class="kpi-label">Low Stock Alerts</span>
            <span class="kpi-val" [ngClass]="(summary()?.lowStockItemsCount || 0) > 0 ? 'text-rose' : 'text-emerald'">
              {{ summary()?.lowStockItemsCount || 0 }} <small class="unit">Variants</small>
            </span>
          </div>
        </div>
      </div>

      <!-- Main Layout: Matrix on Left, Breakdowns on Right -->
      <div class="stock-main-layout mt-4">
        <!-- LEFT: Product Selector & Size-Colour Matrix -->
        <div class="matrix-section">
          <div class="glass-card product-selector-card">
            <div class="selector-header">
              <span class="selector-title">🔍 Inspect Garment Size &times; Colour Matrix</span>
              <div class="quick-stats" *ngIf="currentMatrix()">
                <span class="stat-tag">Brand: <strong>{{ currentMatrix()?.brandName }}</strong></span>
                <span class="stat-tag">Category: <strong>{{ currentMatrix()?.categoryName }}</strong></span>
                <span class="stat-tag">Total Pieces: <strong class="text-white">{{ currentMatrix()?.totalStock }}</strong></span>
              </div>
            </div>

            <div class="selector-dropdown-wrap mt-2">
              <select
                [ngModel]="selectedProductId()"
                (ngModelChange)="onProductSelected($event)"
                class="form-control-select">
                <option value="" disabled>-- Select Garment Article --</option>
                <option *ngFor="let p of products()" [value]="p.id">
                  {{ p.name }} ({{ p.brandName }} &bull; {{ p.totalStock }} Pcs)
                </option>
              </select>
            </div>
          </div>

          <!-- The Dynamic 2D Matrix Table -->
          <div class="glass-card matrix-table-card mt-3">
            <div class="matrix-card-header">
              <div>
                <h3 class="card-title text-white">Size &times; Colour Inventory Grid</h3>
                <p class="card-sub text-muted">Rows represent colours; Columns represent sizes. Click +/- buttons to quick-adjust loose stock.</p>
              </div>
              <div class="matrix-legend">
                <span class="legend-item"><span class="legend-dot healthy"></span> Healthy Stock</span>
                <span class="legend-item"><span class="legend-dot low"></span> Low Stock (&le; Min)</span>
                <span class="legend-item"><span class="legend-dot zero"></span> Out of Stock</span>
              </div>
            </div>

            <div *ngIf="loadingMatrix()" class="loading-state">
              <div class="spinner"></div>
              <span>Computing Size &times; Colour matrix balances...</span>
            </div>

            <div *ngIf="!loadingMatrix() && currentMatrix()" class="table-responsive">
              <table class="matrix-grid-table">
                <thead>
                  <tr>
                    <th class="colour-col-header">Colour / Shade</th>
                    <th *ngFor="let s of currentMatrix()?.sizes" class="size-col-header text-center">
                      <div class="size-col-label">{{ s.sizeName }}</div>
                      <div class="size-col-total">{{ s.totalSizeStock }} pcs</div>
                    </th>
                    <th class="row-total-header text-center">Colour Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let row of currentMatrix()?.rows">
                    <!-- Colour label with real swatch -->
                    <td class="colour-cell">
                      <div class="colour-cell-content">
                        <span class="color-swatch-circle" [style.backgroundColor]="row.colourHex"></span>
                        <span class="colour-name">{{ row.colourName }}</span>
                      </div>
                    </td>

                    <!-- Cells for each size -->
                    <td *ngFor="let size of currentMatrix()?.sizes" class="matrix-data-cell text-center">
                      <ng-container *ngIf="getCell(row, size.sizeId) as cell; else noVariant">
                        <div class="stock-cell-wrap" [ngClass]="getStockStatusClass(cell)">
                          <div class="cell-qty-line">
                            <button
                              class="btn-mini-adjust"
                              [disabled]="cell.currentStock <= 0"
                              (click)="quickAdjust(cell, -1)"
                              title="Deduct 1 piece">-</button>
                            <span class="cell-qty-num">{{ cell.currentStock }}</span>
                            <button
                              class="btn-mini-adjust"
                              (click)="quickAdjust(cell, +1)"
                              title="Add 1 piece">+</button>
                          </div>
                          <span class="cell-barcode-hint">{{ cell.barcode.slice(-4) }}</span>
                        </div>
                      </ng-container>
                      <ng-template #noVariant>
                        <span class="no-variant-dash">&mdash;</span>
                      </ng-template>
                    </td>

                    <!-- Row Total Pieces -->
                    <td class="row-total-cell text-center font-bold">
                      <span class="colour-total-badge">{{ row.totalColourStock }} pcs</span>
                    </td>
                  </tr>

                  <!-- Summary Footer Row -->
                  <tr class="matrix-footer-row">
                    <td class="font-bold text-white">Size Total (All Colours)</td>
                    <td *ngFor="let s of currentMatrix()?.sizes" class="text-center font-bold text-white">
                      {{ s.totalSizeStock }}
                    </td>
                    <td class="text-center font-bold text-fuchsia total-grand">
                      {{ currentMatrix()?.totalStock }} Pcs
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div *ngIf="!loadingMatrix() && !currentMatrix()" class="empty-matrix-state">
              <span class="empty-icon">👔</span>
              <h4>Select a garment above to inspect its live stock matrix</h4>
            </div>
          </div>
        </div>

        <!-- RIGHT: Low Stock Alerts & Brand Distribution -->
        <div class="side-panels">
          <!-- Low Stock Action Panel -->
          <div class="glass-card side-card">
            <div class="side-card-header">
              <div class="flex-align-center gap-2">
                <span class="alert-icon">⚠️</span>
                <h3 class="side-title">Low Stock Re-order Watch</h3>
              </div>
              <span class="badge-count">{{ summary()?.lowStockAlerts?.length || 0 }}</span>
            </div>

            <div class="low-stock-list">
              <div *ngFor="let item of summary()?.lowStockAlerts?.slice(0, 6)" class="low-stock-item">
                <div class="item-left">
                  <h4 class="item-name">{{ item.productName }}</h4>
                  <div class="item-details">
                    <span class="detail-pill size">{{ item.sizeName }}</span>
                    <span class="detail-pill colour">{{ item.colourName }}</span>
                    <span class="detail-sku">{{ item.sku }}</span>
                  </div>
                </div>
                <div class="item-right">
                  <span class="qty-pill danger">{{ item.currentStock }} / {{ item.minStockLevel }} pcs</span>
                  <button class="btn btn-xs btn-outline-fuchsia mt-1" (click)="quickReorderPrompt(item)">
                    Re-order
                  </button>
                </div>
              </div>

              <div *ngIf="(summary()?.lowStockAlerts?.length || 0) === 0" class="empty-alerts">
                <span class="text-emerald">✅ All garment sizes and colours are healthy!</span>
              </div>
            </div>
          </div>

          <!-- Brand Inventory Breakdown -->
          <div class="glass-card side-card mt-3">
            <h3 class="side-title mb-3">🏷️ Brand-Wise Inventory Share</h3>
            <div class="brand-share-list">
              <div *ngFor="let b of summary()?.brandBreakdown" class="brand-share-row">
                <div class="brand-row-header">
                  <span class="b-name">{{ b.brandName }}</span>
                  <span class="b-pieces">{{ b.totalPieces }} Pcs (₹{{ b.totalValuation.toLocaleString('en-IN') }})</span>
                </div>
                <div class="progress-bar-bg">
                  <div
                    class="progress-bar-fill"
                    [style.width.%]="getBrandPercentage(b.totalPieces)"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Popular Size Breakdown -->
          <div class="glass-card side-card mt-3">
            <h3 class="side-title mb-3">📏 Overall Size Stock Distribution</h3>
            <div class="size-chips-display">
              <div *ngFor="let s of summary()?.sizeBreakdown" class="size-stat-chip">
                <span class="s-name">{{ s.sizeName }}</span>
                <span class="s-count">{{ s.totalPieces }} pcs</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-inventory-page {
      padding: 1.5rem;
      max-width: 1600px;
      margin: 0 auto;
    }

    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(236, 72, 153, 0.12);
      border: 1px solid rgba(236, 72, 153, 0.3);
      color: #f472b6;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
    }

    .pill-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ec4899;
      box-shadow: 0 0 8px #ec4899;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.5rem;
      gap: 1rem;
    }

    .page-title {
      font-size: 1.75rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .page-subtitle {
      font-size: 0.875rem;
      color: #94a3b8;
      margin-top: 0.25rem;
    }

    .header-actions {
      display: flex;
      gap: 0.75rem;
    }

    /* KPI Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }

    .glass-card {
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      backdrop-filter: blur(12px);
    }

    .kpi-card {
      padding: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .kpi-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.35rem;
      flex-shrink: 0;
    }

    .bg-blue-subtle { background: rgba(59, 130, 246, 0.15); border: 1px solid rgba(59, 130, 246, 0.3); }
    .bg-purple-subtle { background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.3); }
    .bg-fuchsia-subtle { background: rgba(236, 72, 153, 0.15); border: 1px solid rgba(236, 72, 153, 0.3); }
    .bg-rose-subtle { background: rgba(244, 63, 94, 0.15); border: 1px solid rgba(244, 63, 94, 0.3); }

    .kpi-label {
      display: block;
      font-size: 0.75rem;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .kpi-val {
      font-size: 1.5rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }

    .unit {
      font-size: 0.85rem;
      font-weight: 600;
      color: #94a3b8;
    }

    .border-rose {
      border-color: rgba(244, 63, 94, 0.4);
    }

    /* Main Layout */
    .stock-main-layout {
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: 1.5rem;
      align-items: start;
    }

    /* Product Selector */
    .product-selector-card {
      padding: 1.25rem;
    }

    .selector-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .selector-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #ffffff;
    }

    .quick-stats {
      display: flex;
      gap: 0.75rem;
    }

    .stat-tag {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 0.2rem 0.6rem;
      border-radius: 6px;
      font-size: 0.75rem;
      color: #cbd5e1;
    }

    .form-control-select {
      width: 100%;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(236, 72, 153, 0.35);
      border-radius: 8px;
      padding: 0.65rem 0.85rem;
      color: #ffffff;
      font-size: 0.9rem;
      font-weight: 600;
      outline: none;
    }

    .form-control-select option {
      background: #0f172a;
      color: #ffffff;
    }

    /* Matrix Table */
    .matrix-table-card {
      padding: 1.25rem;
    }

    .matrix-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.25rem;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .card-title {
      font-size: 1.15rem;
      font-weight: 700;
    }

    .card-sub {
      font-size: 0.8rem;
      margin-top: 0.2rem;
    }

    .matrix-legend {
      display: flex;
      gap: 1rem;
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }

    .legend-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .legend-dot.healthy { background: #10b981; }
    .legend-dot.low { background: #f59e0b; }
    .legend-dot.zero { background: #ef4444; }

    .matrix-grid-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 6px;
    }

    .colour-col-header, .size-col-header, .row-total-header {
      padding: 0.65rem 0.75rem;
      background: rgba(0, 0, 0, 0.35);
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #cbd5e1;
    }

    .size-col-label {
      font-size: 0.85rem;
      color: #f472b6;
    }

    .size-col-total {
      font-size: 0.7rem;
      color: #64748b;
      font-weight: 500;
    }

    .colour-cell {
      padding: 0.6rem 0.75rem;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
    }

    .colour-cell-content {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .color-swatch-circle {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.3);
      flex-shrink: 0;
    }

    .colour-name {
      font-size: 0.85rem;
      font-weight: 600;
      color: #ffffff;
    }

    .stock-cell-wrap {
      padding: 0.45rem 0.5rem;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.15rem;
      transition: all 0.2s;
    }

    .stock-cell-wrap.healthy {
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .stock-cell-wrap.low {
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.4);
    }

    .stock-cell-wrap.zero {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.3);
    }

    .cell-qty-line {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }

    .btn-mini-adjust {
      width: 20px;
      height: 20px;
      border-radius: 4px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      font-size: 0.75rem;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      line-height: 1;
      padding: 0;
      transition: background 0.15s;
    }

    .btn-mini-adjust:hover:not(:disabled) {
      background: #ec4899;
      border-color: #ec4899;
    }

    .cell-qty-num {
      font-size: 0.95rem;
      font-weight: 800;
      min-width: 26px;
      color: #ffffff;
    }

    .cell-barcode-hint {
      font-size: 0.65rem;
      font-family: monospace;
      color: #64748b;
    }

    .no-variant-dash {
      color: #475569;
      font-size: 1.1rem;
    }

    .row-total-cell {
      padding: 0.6rem 0.75rem;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
    }

    .colour-total-badge {
      background: rgba(236, 72, 153, 0.15);
      color: #f472b6;
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      font-size: 0.8rem;
    }

    .matrix-footer-row td {
      padding: 0.75rem;
      background: rgba(0, 0, 0, 0.4);
      border-radius: 8px;
    }

    .total-grand {
      font-size: 0.95rem;
    }

    /* Side Panels */
    .side-card {
      padding: 1.25rem;
    }

    .side-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }

    .side-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #ffffff;
    }

    .badge-count {
      background: rgba(244, 63, 94, 0.2);
      border: 1px solid rgba(244, 63, 94, 0.4);
      color: #fda4af;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
    }

    .low-stock-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .low-stock-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.65rem 0.75rem;
      background: rgba(0, 0, 0, 0.25);
      border-radius: 8px;
      border-left: 3px solid #f43f5e;
    }

    .item-name {
      font-size: 0.825rem;
      font-weight: 700;
      color: #ffffff;
    }

    .item-details {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.2rem;
    }

    .detail-pill {
      font-size: 0.68rem;
      padding: 0.1rem 0.35rem;
      border-radius: 4px;
      font-weight: 600;
    }

    .detail-pill.size { background: rgba(99, 102, 241, 0.2); color: #a5b4fc; }
    .detail-pill.colour { background: rgba(236, 72, 153, 0.2); color: #f472b6; }

    .detail-sku {
      font-size: 0.65rem;
      font-family: monospace;
      color: #64748b;
    }

    .qty-pill.danger {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      color: #f43f5e;
      background: rgba(244, 63, 94, 0.1);
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
    }

    /* Brand Share */
    .brand-share-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .brand-row-header {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      margin-bottom: 0.25rem;
    }

    .b-name { color: #ffffff; font-weight: 600; }
    .b-pieces { color: #94a3b8; }

    .progress-bar-bg {
      height: 6px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 999px;
      overflow: hidden;
    }

    .progress-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #ec4899, #a855f7);
      border-radius: 999px;
    }

    /* Size Chips */
    .size-chips-display {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .size-stat-chip {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      padding: 0.4rem 0.65rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 60px;
    }

    .s-name { font-size: 0.8rem; font-weight: 800; color: #f472b6; }
    .s-count { font-size: 0.7rem; color: #cbd5e1; }

    /* Common Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.85rem;
      font-weight: 600;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .btn-xs { padding: 0.2rem 0.5rem; font-size: 0.7rem; }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #ffffff;
    }

    .btn-secondary:hover { background: rgba(255, 255, 255, 0.12); }

    .btn-outline-fuchsia {
      background: rgba(236, 72, 153, 0.1);
      border: 1px solid rgba(236, 72, 153, 0.35);
      color: #f472b6;
    }

    .btn-outline-fuchsia:hover {
      background: rgba(236, 72, 153, 0.2);
      color: #ffffff;
    }

    .loading-state, .empty-matrix-state {
      padding: 3rem 1rem;
      text-align: center;
      color: #94a3b8;
    }

    .empty-icon { font-size: 2.5rem; display: block; margin-bottom: 0.5rem; }

    .spinner {
      width: 28px;
      height: 28px;
      border: 3px solid rgba(236, 72, 153, 0.2);
      border-top-color: #ec4899;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 0.75rem;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .flex-align-center { display: flex; align-items: center; }
    .gap-2 { gap: 0.5rem; }
    .mt-1 { margin-top: 0.25rem; }
    .mt-2 { margin-top: 0.5rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1rem; }
    .mb-3 { margin-bottom: 0.75rem; }
    .text-white { color: #ffffff; }
    .text-indigo { color: #a5b4fc; }
    .text-fuchsia { color: #f472b6; }
    .text-rose { color: #f43f5e; }
    .text-emerald { color: #10b981; }
    .text-muted { color: #94a3b8; }
    .font-bold { font-weight: 700; }
  `]
})
export class ClothInventoryStockComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  summary = signal<ClothInventorySummary | null>(null);
  products = signal<ClothProductDetail[]>([]);
  selectedProductId = signal<string>('');
  currentMatrix = signal<ClothStockMatrix | null>(null);
  loadingMatrix = signal<boolean>(false);

  ngOnInit(): void {
    this.loadSummary();
    this.loadProducts();
  }

  loadSummary(): void {
    this.clothService.getInventorySummary().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.summary.set(res.data);
        }
      }
    });
  }

  loadProducts(): void {
    this.clothService.getProducts().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.products.set(res.data);
          if (res.data.length > 0) {
            this.selectedProductId.set(res.data[0].id);
            this.loadMatrix(res.data[0].id);
          }
        }
      }
    });
  }

  onProductSelected(productId: string): void {
    this.selectedProductId.set(productId);
    this.loadMatrix(productId);
  }

  loadMatrix(productId: string): void {
    if (!productId) return;
    this.loadingMatrix.set(true);
    this.clothService.getStockMatrix(productId).subscribe({
      next: (res) => {
        this.loadingMatrix.set(false);
        if (res.isSuccess && res.data) {
          this.currentMatrix.set(res.data);
        }
      },
      error: () => this.loadingMatrix.set(false)
    });
  }

  getCell(row: any, sizeId: string): MatrixCellVariant | undefined {
    return row.cells.find((c: MatrixCellVariant) => c.sizeId === sizeId);
  }

  getStockStatusClass(cell: MatrixCellVariant): string {
    if (cell.currentStock <= 0) return 'zero';
    if (cell.currentStock <= cell.minStockLevel) return 'low';
    return 'healthy';
  }

  quickAdjust(cell: MatrixCellVariant, diff: number): void {
    const nextVal = Math.max(0, cell.currentStock + diff);
    this.clothService.updateVariantStock(cell.variantId, nextVal).subscribe({
      next: () => {
        cell.currentStock = nextVal;
        this.notify.success('Stock Updated', `${cell.sku} is now ${nextVal} Pcs.`);
        this.loadSummary();
      }
    });
  }

  quickReorderPrompt(item: any): void {
    this.notify.info(`Added ${item.productName} (${item.sizeName}, ${item.colourName}) to pending Purchase Order.`);
  }

  getBrandPercentage(pieces: number): number {
    const total = this.summary()?.totalGarmentPieces || 1;
    return Math.min(100, Math.round((pieces / total) * 100));
  }
}
