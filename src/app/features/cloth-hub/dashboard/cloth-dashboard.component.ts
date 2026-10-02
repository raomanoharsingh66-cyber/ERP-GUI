import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ModuleContextService } from '../../../core/services/module-context.service';

interface BrandStockItem {
  brand: string;
  totalPieces: number;
  inventoryValue: number;
  fastSellingCategory: string;
}

interface SizeMatrixRow {
  productName: string;
  category: string;
  s: number;
  m: number;
  l: number;
  xl: number;
  xxl: number;
  total: number;
}

interface ColourDistribution {
  colourName: string;
  hex: string;
  stockPcs: number;
  sharePercent: number;
}

@Component({
  selector: 'app-cloth-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="cloth-dashboard animate-fade-in">
      <!-- Top Retail Welcome Header -->
      <div class="cloth-header">
        <div class="header-titles">
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; READYMADE RETAIL SYSTEM</span>
          </div>
          <h1 class="page-title mt-1">Cloth Hub Retail Dashboard</h1>
          <p class="page-subtitle">Real-time garment inventory, size-colour variant matrix, retail POS analytics & vendor payables.</p>
        </div>

        <div class="header-actions">
          <button (click)="openQuickPos()" class="btn btn-pos" title="Launch Keyboard-Friendly Retail POS">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <span>POS Billing (F2)</span>
          </button>

          <a routerLink="/cloth-hub/inventory/box-pack" class="btn btn-secondary" title="Inward Box/Pack Assortment">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <span>Box / Pack Inward</span>
          </a>

          <button (click)="moduleContext.setModule('bizflow')" class="btn btn-switch" title="Switch to BizFlow Industrial ERP">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <span>Switch to BizFlow ERP</span>
          </button>
        </div>
      </div>

      <!-- Retail KPI Cards Grid -->
      <div class="kpi-grid">
        <div class="glass-panel kpi-card">
          <div class="kpi-icon-wrap icon-fuchsia">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">Today's Retail Sales</span>
            <span class="kpi-value text-white">₹{{ todaysSales().toLocaleString('en-IN') }}</span>
            <span class="kpi-subtext text-emerald">&uarr; 38 Invoices issued</span>
          </div>
        </div>

        <div class="glass-panel kpi-card">
          <div class="kpi-icon-wrap icon-emerald">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">Est. Gross Profit (Margin)</span>
            <span class="kpi-value text-emerald">₹{{ grossProfit().toLocaleString('en-IN') }}</span>
            <span class="kpi-subtext">Avg Retail Margin: 34.2%</span>
          </div>
        </div>

        <div class="glass-panel kpi-card">
          <div class="kpi-icon-wrap icon-indigo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">Total Garments on Hand</span>
            <span class="kpi-value text-indigo">{{ totalGarmentPieces().toLocaleString('en-IN') }} Pcs</span>
            <span class="kpi-subtext text-secondary">Valuation: ₹{{ inventoryValue().toLocaleString('en-IN') }}</span>
          </div>
        </div>

        <div class="glass-panel kpi-card">
          <div class="kpi-icon-wrap icon-amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div class="kpi-content">
            <span class="kpi-label">Low Stock Variants</span>
            <span class="kpi-value text-amber">{{ lowStockVariants() }} Variants</span>
            <span class="kpi-subtext text-rose">Reorder alert triggered</span>
          </div>
        </div>
      </div>

      <!-- Main Two-Column Row -->
      <div class="cloth-grid-two">
        <!-- Left: Size-Wise Stock Availability Matrix (Section 5) -->
        <div class="glass-panel card-panel">
          <div class="card-header-bar">
            <div>
              <h2 class="card-headline">Size-Wise Stock Availability Matrix</h2>
              <span class="card-tagline">Real-time piece availability across standard garment size codes</span>
            </div>
            <a routerLink="/cloth-hub/inventory/by-size" class="btn-text-action">View All Sizes &rarr;</a>
          </div>

          <div class="table-responsive">
            <table class="cloth-table">
              <thead>
                <tr>
                  <th>Product / Article</th>
                  <th>Category</th>
                  <th class="text-center">S</th>
                  <th class="text-center">M</th>
                  <th class="text-center">L</th>
                  <th class="text-center">XL</th>
                  <th class="text-center">XXL</th>
                  <th class="text-right">Total Pcs</th>
                </tr>
              </thead>
              <tbody>
                @for (row of sizeMatrix(); track row.productName) {
                  <tr>
                    <td>
                      <strong class="text-white">{{ row.productName }}</strong>
                    </td>
                    <td>
                      <span class="category-chip">{{ row.category }}</span>
                    </td>
                    <td class="text-center font-mono" [class.text-rose]="row.s < 5" [class.text-emerald]="row.s >= 10">
                      {{ row.s }}
                    </td>
                    <td class="text-center font-mono" [class.text-rose]="row.m < 5" [class.text-emerald]="row.m >= 10">
                      {{ row.m }}
                    </td>
                    <td class="text-center font-mono" [class.text-rose]="row.l < 5" [class.text-emerald]="row.l >= 10">
                      {{ row.l }}
                    </td>
                    <td class="text-center font-mono" [class.text-rose]="row.xl < 5" [class.text-emerald]="row.xl >= 10">
                      {{ row.xl }}
                    </td>
                    <td class="text-center font-mono" [class.text-rose]="row.xxl < 5" [class.text-emerald]="row.xxl >= 10">
                      {{ row.xxl }}
                    </td>
                    <td class="text-right font-mono font-bold text-indigo">
                      {{ row.total }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right: Colour Distribution & Quick POS Panel -->
        <div class="flex flex-col gap-4">
          <!-- Colour Stock Distribution -->
          <div class="glass-panel card-panel">
            <div class="card-header-bar">
              <div>
                <h2 class="card-headline">Colour-Wise Stock Share</h2>
                <span class="card-tagline">Inventory breakdown by fabric shade</span>
              </div>
              <a routerLink="/cloth-hub/inventory/by-colour" class="btn-text-action">All Colours &rarr;</a>
            </div>

            <div class="colour-list">
              @for (c of colours(); track c.colourName) {
                <div class="colour-row">
                  <div class="colour-info">
                    <span class="colour-dot" [style.background-color]="c.hex"></span>
                    <span class="colour-name">{{ c.colourName }}</span>
                  </div>
                  <div class="colour-stats">
                    <span class="font-mono text-xs">{{ c.stockPcs }} Pcs</span>
                    <span class="colour-bar-wrap">
                      <span class="colour-bar" [style.width.%]="c.sharePercent"></span>
                    </span>
                    <span class="text-xs text-muted w-10 text-right">{{ c.sharePercent }}%</span>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Brand-Wise Stock Overview -->
          <div class="glass-panel card-panel">
            <div class="card-header-bar">
              <div>
                <h2 class="card-headline">Brand Inventory Share</h2>
                <span class="card-tagline">Stock distribution across vendor brands</span>
              </div>
              <a routerLink="/cloth-hub/inventory/by-brand" class="btn-text-action">Manage &rarr;</a>
            </div>

            <div class="brand-list">
              @for (b of brands(); track b.brand) {
                <div class="brand-item">
                  <div>
                    <strong class="text-white text-sm">{{ b.brand }}</strong>
                    <span class="text-xs text-muted block">Top: {{ b.fastSellingCategory }}</span>
                  </div>
                  <div class="text-right">
                    <span class="text-sm font-mono font-bold text-fuchsia">{{ b.totalPieces }} Pcs</span>
                    <span class="text-xs text-muted block">₹{{ b.inventoryValue.toLocaleString('en-IN') }}</span>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-dashboard {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .cloth-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
      background: rgba(236, 72, 153, 0.15);
      border: 1px solid rgba(236, 72, 153, 0.35);
      color: #f472b6;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .pill-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ec4899;
    }
    .page-title {
      font-size: 1.75rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
    }
    .page-subtitle {
      font-size: 0.85rem;
      color: var(--text-secondary);
      margin: 0.25rem 0 0;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .btn-pos {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: linear-gradient(135deg, #ec4899 0%, #a855f7 100%);
      color: #ffffff;
      padding: 0.6rem 1.1rem;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.85rem;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(236, 72, 153, 0.4);
      transition: all 0.2s ease;
    }
    .btn-pos:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(236, 72, 153, 0.6);
    }
    .btn-switch {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.4);
      color: #a5b4fc;
      padding: 0.55rem 0.9rem;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-switch:hover {
      background: rgba(99, 102, 241, 0.25);
      border-color: rgba(99, 102, 241, 0.7);
      color: #ffffff;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1.25rem;
    }
    @media (max-width: 1024px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 640px) {
      .kpi-grid { grid-template-columns: 1fr; }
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
    }
    .icon-fuchsia {
      background: rgba(236, 72, 153, 0.15);
      color: #f472b6;
      border: 1px solid rgba(236, 72, 153, 0.3);
    }
    .icon-emerald {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(168, 185, 129, 0.3);
    }
    .icon-indigo {
      background: rgba(99, 102, 241, 0.15);
      color: #818cf8;
      border: 1px solid rgba(99, 102, 241, 0.3);
    }
    .icon-amber {
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.3);
    }
    .kpi-content {
      display: flex;
      flex-direction: column;
    }
    .kpi-label {
      font-size: 0.75rem;
      color: var(--text-secondary);
      font-weight: 600;
    }
    .kpi-value {
      font-size: 1.35rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      line-height: 1.2;
      margin: 0.15rem 0;
    }
    .kpi-subtext {
      font-size: 0.725rem;
      color: var(--text-muted);
    }
    .cloth-grid-two {
      display: grid;
      grid-template-columns: 1.6fr 1fr;
      gap: 1.25rem;
    }
    @media (max-width: 1024px) {
      .cloth-grid-two { grid-template-columns: 1fr; }
    }
    .card-panel {
      padding: 1.25rem;
    }
    .card-header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .card-headline {
      font-size: 1.05rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0;
    }
    .card-tagline {
      font-size: 0.75rem;
      color: var(--text-muted);
      display: block;
    }
    .btn-text-action {
      font-size: 0.75rem;
      font-weight: 600;
      color: #f472b6;
      text-decoration: none;
      transition: color 0.2s;
    }
    .btn-text-action:hover {
      color: #ec4899;
    }
    .table-responsive {
      overflow-x: auto;
    }
    .cloth-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.825rem;
    }
    .cloth-table th {
      padding: 0.6rem 0.75rem;
      color: var(--text-muted);
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-bottom: 1px solid var(--border-subtle);
    }
    .cloth-table td {
      padding: 0.75rem;
      border-bottom: 1px solid var(--border-subtle);
    }
    .category-chip {
      display: inline-block;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
      font-size: 0.7rem;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-secondary);
    }
    .colour-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .colour-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .colour-info {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .colour-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }
    .colour-name {
      font-size: 0.8rem;
      color: var(--text-primary);
    }
    .colour-stats {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .colour-bar-wrap {
      width: 80px;
      height: 6px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
      display: block;
    }
    .colour-bar {
      display: block;
      height: 100%;
      background: linear-gradient(90deg, #ec4899, #a855f7);
      border-radius: 3px;
    }
    .brand-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .brand-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }
    .brand-item:last-child {
      border-bottom: none;
    }
    .w-10 { width: 2.5rem; }
    .text-fuchsia { color: #f472b6 !important; }
  `]
})
export class ClothDashboardComponent {
  moduleContext = inject(ModuleContextService);

  todaysSales = signal<number>(42850);
  grossProfit = signal<number>(14650);
  totalGarmentPieces = signal<number>(3420);
  inventoryValue = signal<number>(1845000);
  lowStockVariants = signal<number>(14);

  sizeMatrix = signal<SizeMatrixRow[]>([
    { productName: "Men's Cotton Formal Shirt", category: "Formal Shirts", s: 8, m: 18, l: 22, xl: 14, xxl: 6, total: 68 },
    { productName: "Slim Fit Stretch Denim Jeans", category: "Denim & Jeans", s: 4, m: 15, l: 19, xl: 12, xxl: 4, total: 54 },
    { productName: "Women's Anarkali Embroidered Kurti", category: "Ethnic Kurtis", s: 12, m: 24, l: 20, xl: 10, xxl: 2, total: 68 },
    { productName: "Casual Round Neck Cotton T-Shirt", category: "Casual T-Shirts", s: 15, m: 35, l: 40, xl: 25, xxl: 12, total: 127 },
    { productName: "Kanjivaram Silk Zari Saree", category: "Ethnic Sarees", s: 0, m: 0, l: 0, xl: 0, xxl: 0, total: 45 }
  ]);

  colours = signal<ColourDistribution[]>([
    { colourName: "Jet Black", hex: "#111827", stockPcs: 840, sharePercent: 28 },
    { colourName: "Navy Blue", hex: "#1e3a8a", stockPcs: 690, sharePercent: 23 },
    { colourName: "Crisp White", hex: "#f8fafc", stockPcs: 580, sharePercent: 19 },
    { colourName: "Olive Green", hex: "#4d7c0f", stockPcs: 420, sharePercent: 14 },
    { colourName: "Deep Maroon", hex: "#881337", stockPcs: 360, sharePercent: 12 }
  ]);

  brands = signal<BrandStockItem[]>([
    { brand: "Allen Solly", totalPieces: 640, inventoryValue: 480000, fastSellingCategory: "Casual Shirts" },
    { brand: "Manyavar Ethnic", totalPieces: 420, inventoryValue: 560000, fastSellingCategory: "Kurta Sets" },
    { brand: "Raymond Fine", totalPieces: 510, inventoryValue: 390000, fastSellingCategory: "Trouser Fabrics" },
    { brand: "Levi's Denim", totalPieces: 580, inventoryValue: 415000, fastSellingCategory: "Stretch Jeans" }
  ]);

  openQuickPos(): void {
    // Quick POS shortcut route
    alert("Launching Retail POS Quick Billing module (Phase 5)...");
  }
}
