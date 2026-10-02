import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothDailySalesReport,
  ClothProfitMarginReport,
  ClothSizeColourPerformanceReport,
  ClothApparelGstReport
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="reports-page animate-fade-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; RETAIL ANALYTICS & INTELLIGENCE</span>
          </div>
          <h1 class="page-title mt-1">Retail Reports & Financial Analytics</h1>
          <p class="page-subtitle">Analyze daily sales, apparel gross margins, brand profitability, size-colour velocity, and GSTR-1 tax summaries.</p>
        </div>

        <div class="header-actions">
          <button class="btn btn-secondary" (click)="printReport()">
            <span>🖨️ Print Report</span>
          </button>
          <a routerLink="/cloth-hub/sales/pos" class="btn btn-primary">
            <span>⚡ Open POS Terminal</span>
          </a>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="report-tabs-bar glass-card">
        <button
          class="tab-btn"
          [class.active]="activeTab === 'sales'"
          (click)="switchTab('sales')"
        >
          <span>📈 Daily & Monthly Sales</span>
        </button>
        <button
          class="tab-btn"
          [class.active]="activeTab === 'profit'"
          (click)="switchTab('profit')"
        >
          <span>💰 Profit & Gross Margins</span>
        </button>
        <button
          class="tab-btn"
          [class.active]="activeTab === 'velocity'"
          (click)="switchTab('velocity')"
        >
          <span>🎯 Size & Colour Velocity</span>
        </button>
        <button
          class="tab-btn"
          [class.active]="activeTab === 'gst'"
          (click)="switchTab('gst')"
        >
          <span>📑 Apparel GSTR-1 Tax Summary</span>
        </button>
      </div>

      <!-- TAB 1: DAILY & MONTHLY SALES REPORT -->
      <div class="tab-content" *ngIf="activeTab === 'sales'">
        <!-- Date Filter & Quick Range -->
        <div class="glass-card filter-strip">
          <div class="date-range-inputs">
            <div class="input-item">
              <label>From Date:</label>
              <input type="date" [(ngModel)]="salesFromDate" (change)="loadDailySales()" class="form-input" />
            </div>
            <div class="input-item">
              <label>To Date:</label>
              <input type="date" [(ngModel)]="salesToDate" (change)="loadDailySales()" class="form-input" />
            </div>
          </div>

          <div class="quick-presets">
            <button class="preset-btn" (click)="setRange(7); loadDailySales()">Last 7 Days</button>
            <button class="preset-btn" (click)="setRange(14); loadDailySales()">Last 14 Days</button>
            <button class="preset-btn" (click)="setRange(30); loadDailySales()">Last 30 Days</button>
          </div>
        </div>

        <!-- Sales KPI Strip -->
        <div class="kpi-strip mt-3">
          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-emerald">₹</div>
            <div>
              <span class="kpi-lbl">Total Net Sales</span>
              <div class="kpi-val text-emerald">₹{{ dailySales()?.totalNetSales || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">{{ dailySales()?.totalBillsCount || 0 }} bills in period</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-blue">👕</div>
            <div>
              <span class="kpi-lbl">Total Garments Sold</span>
              <div class="kpi-val text-blue">{{ dailySales()?.totalGarmentsSold || 0 }} Pcs</div>
              <span class="kpi-sub">Avg Basket: ₹{{ dailySales()?.averageBasketValue || 0 | number:'1.0-0' }} / bill</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-purple">💵</div>
            <div>
              <span class="kpi-lbl">Cash Collections</span>
              <div class="kpi-val text-purple">₹{{ dailySales()?.totalCashCollections || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Counter cash drawer</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-amber">📱</div>
            <div>
              <span class="kpi-lbl">UPI & Card Digital</span>
              <div class="kpi-val text-amber">₹{{ dailySales()?.totalDigitalCollections || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Direct bank settlements</span>
            </div>
          </div>
        </div>

        <!-- Daily Breakdown Table -->
        <div class="glass-card table-card mt-3">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th class="text-center">Bills</th>
                  <th class="text-center">Garments Sold</th>
                  <th class="text-right">Gross Sales</th>
                  <th class="text-right">Discount</th>
                  <th class="text-right">GST Tax</th>
                  <th class="text-right">Returns Ded.</th>
                  <th class="text-right">Net Sales</th>
                  <th class="text-right">Cash</th>
                  <th class="text-right">Digital</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let row of dailySales()?.dailyBreakdown">
                  <td><strong>{{ row.dateFormatted }}</strong></td>
                  <td class="text-center"><span class="badge-qty">{{ row.billsCount }}</span></td>
                  <td class="text-center font-bold text-white">{{ row.garmentsSoldCount }} Pcs</td>
                  <td class="text-right text-muted">₹{{ row.grossSales | number:'1.2-2' }}</td>
                  <td class="text-right text-amber">-₹{{ row.discountGiven | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ row.taxCollected | number:'1.2-2' }}</td>
                  <td class="text-right text-danger">
                    {{ row.returnsDeducted > 0 ? '-₹' + (row.returnsDeducted | number:'1.2-2') : '₹0.00' }}
                  </td>
                  <td class="text-right font-bold text-emerald">₹{{ row.netSales | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ row.cashAmount | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ row.digitalAmount | number:'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 2: PROFIT & GROSS MARGINS -->
      <div class="tab-content" *ngIf="activeTab === 'profit'">
        <div class="kpi-strip">
          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-emerald">💎</div>
            <div>
              <span class="kpi-lbl">Total Gross Profit</span>
              <div class="kpi-val text-emerald">₹{{ profitReport()?.totalGrossProfit || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Revenue minus COGS</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-purple">📊</div>
            <div>
              <span class="kpi-lbl">Overall Margin %</span>
              <div class="kpi-val text-purple">{{ profitReport()?.overallMarginPercentage || 0 }}%</div>
              <span class="kpi-sub">Retail average profit margin</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-blue">💰</div>
            <div>
              <span class="kpi-lbl">Total Sales Revenue</span>
              <div class="kpi-val text-blue">₹{{ profitReport()?.totalRevenue || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Gross realized billings</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-amber">📦</div>
            <div>
              <span class="kpi-lbl">Cost of Goods Sold (COGS)</span>
              <div class="kpi-val text-amber">₹{{ profitReport()?.totalCogs || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Acquisition / manufacturer cost</span>
            </div>
          </div>
        </div>

        <!-- Brand-wise Profitability Breakdown -->
        <h3 class="section-heading mt-4">Brand-Wise Profitability & Margin Share</h3>
        <div class="brand-profit-grid">
          <div class="glass-card brand-card" *ngFor="let b of profitReport()?.brandPerformance">
            <div class="brand-card-top">
              <span class="brand-title">{{ b.brandName }}</span>
              <span class="margin-badge">{{ b.marginPercentage }}% Margin</span>
            </div>
            <div class="brand-stats">
              <div class="b-stat">
                <span class="lbl">Sold:</span>
                <span class="val font-bold">{{ b.piecesSold }} Pcs</span>
              </div>
              <div class="b-stat">
                <span class="lbl">Revenue:</span>
                <span class="val">₹{{ b.revenue | number:'1.0-0' }}</span>
              </div>
              <div class="b-stat">
                <span class="lbl">Gross Profit:</span>
                <span class="val text-emerald font-bold">₹{{ b.grossProfit | number:'1.0-0' }}</span>
              </div>
            </div>
            <div class="margin-progress-bg">
              <div class="margin-progress-bar" [style.width.%]="b.marginPercentage"></div>
            </div>
          </div>
        </div>

        <!-- Top 15 Profitable Items Table -->
        <h3 class="section-heading mt-4">Top Profitable Garment Styles</h3>
        <div class="glass-card table-card mt-2">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Garment / Style</th>
                  <th>Brand</th>
                  <th>Size</th>
                  <th>Colour</th>
                  <th class="text-center">Sold Qty</th>
                  <th class="text-right">Revenue</th>
                  <th class="text-right">COGS Cost</th>
                  <th class="text-right">Gross Profit</th>
                  <th class="text-center">Margin %</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let it of profitReport()?.topProfitableItems">
                  <td><strong>{{ it.productName }}</strong></td>
                  <td><span class="brand-pill-sm">{{ it.brandName }}</span></td>
                  <td><span class="size-pill-sm">{{ it.sizeName }}</span></td>
                  <td>{{ it.colourName }}</td>
                  <td class="text-center font-bold">{{ it.quantitySold }} Pcs</td>
                  <td class="text-right text-muted">₹{{ it.sellingRevenue | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ it.estimatedCostOfGoodsSold | number:'1.2-2' }}</td>
                  <td class="text-right font-bold text-emerald">₹{{ it.grossProfit | number:'1.2-2' }}</td>
                  <td class="text-center font-bold text-primary">{{ it.marginPercentage }}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 3: SIZE & COLOUR VELOCITY -->
      <div class="tab-content" *ngIf="activeTab === 'velocity'">
        <div class="velocity-grid">
          <!-- Size Velocity Section -->
          <div class="glass-card velocity-card">
            <h3 class="card-head-title">
              <span>📏 Size-Wise Sales Velocity & Share</span>
              <span class="sub-label">Fastest moving apparel sizes</span>
            </h3>

            <div class="velocity-list">
              <div class="velocity-row" *ngFor="let s of sizeColourReport()?.sizeRankings">
                <div class="v-meta">
                  <span class="size-chip-lg">{{ s.sizeName }}</span>
                  <div class="v-labels">
                    <strong>{{ s.piecesSold }} Pcs Sold</strong>
                    <span class="text-xs text-muted">₹{{ s.revenue | number:'1.2-2' }} revenue</span>
                  </div>
                  <span
                    class="status-chip ml-auto"
                    [class.fast]="s.velocityStatus === 'Fast Moving'"
                    [class.normal]="s.velocityStatus === 'Normal'"
                    [class.slow]="s.velocityStatus === 'Slow Moving'"
                  >
                    {{ s.velocityStatus }}
                  </span>
                </div>
                <div class="progress-wrap">
                  <div class="progress-fill" [style.width.%]="s.sharePercentage"></div>
                  <span class="progress-pct">{{ s.sharePercentage }}% Share</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Colour Velocity Section -->
          <div class="glass-card velocity-card">
            <h3 class="card-head-title">
              <span>🎨 Colour-Wise Sales Share</span>
              <span class="sub-label">Customer favourite colorways</span>
            </h3>

            <div class="velocity-list">
              <div class="velocity-row" *ngFor="let c of sizeColourReport()?.colourRankings">
                <div class="v-meta">
                  <span class="color-swatch-lg" [style.background-color]="c.colourHex"></span>
                  <div class="v-labels">
                    <strong>{{ c.colourName }}</strong>
                    <span class="text-xs text-muted">{{ c.piecesSold }} Pcs &bull; ₹{{ c.revenue | number:'1.2-2' }}</span>
                  </div>
                  <span class="share-badge ml-auto">{{ c.sharePercentage }}%</span>
                </div>
                <div class="progress-wrap">
                  <div class="progress-fill color-fill" [style.width.%]="c.sharePercentage" [style.background-color]="c.colourHex"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 4: APPAREL GSTR-1 TAX REPORT -->
      <div class="tab-content" *ngIf="activeTab === 'gst'">
        <div class="kpi-strip">
          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-emerald">📑</div>
            <div>
              <span class="kpi-lbl">Total Taxable Value</span>
              <div class="kpi-val text-emerald">₹{{ gstReport()?.totalTaxableValue || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Net base value (Excl. Tax)</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-purple">🏛️</div>
            <div>
              <span class="kpi-lbl">Total GST Collected</span>
              <div class="kpi-val text-purple">₹{{ gstReport()?.totalGstAmount || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">CGST + SGST Combined</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-blue">🇮🇳</div>
            <div>
              <span class="kpi-lbl">CGST / SGST Split</span>
              <div class="kpi-split-row">
                <span>CGST: ₹{{ gstReport()?.totalCgst || 0 | number:'1.2-2' }}</span>
                <span>SGST: ₹{{ gstReport()?.totalSgst || 0 | number:'1.2-2' }}</span>
              </div>
              <span class="kpi-sub">Equal 50-50 share</span>
            </div>
          </div>

          <div class="glass-card kpi-card">
            <div class="kpi-icon bg-amber">🧾</div>
            <div>
              <span class="kpi-lbl">Gross Realized Sales</span>
              <div class="kpi-val text-amber">₹{{ gstReport()?.totalGrossWithGst || 0 | number:'1.2-2' }}</div>
              <span class="kpi-sub">Taxable + GST included</span>
            </div>
          </div>
        </div>

        <!-- GST Slabs Table -->
        <h3 class="section-heading mt-4">Apparel Rate Slabs (5% vs 12% GST)</h3>
        <div class="glass-card table-card mt-2">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>GST Rate</th>
                  <th>Apparel Value Bracket</th>
                  <th class="text-center">Invoices</th>
                  <th class="text-right">Taxable Amount</th>
                  <th class="text-right">CGST</th>
                  <th class="text-right">SGST</th>
                  <th class="text-right">Total Tax Amount</th>
                  <th class="text-right">Gross Total</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let s of gstReport()?.slabs">
                  <td><span class="slab-pill">{{ s.gstRate }}% GST</span></td>
                  <td>{{ s.gstRate === 5 ? 'Garments <= ₹1,000' : 'Garments > ₹1,000' }}</td>
                  <td class="text-center font-bold">{{ s.invoiceCount }}</td>
                  <td class="text-right font-medium">₹{{ s.taxableAmount | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ s.cgstAmount | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ s.sgstAmount | number:'1.2-2' }}</td>
                  <td class="text-right font-bold text-purple">₹{{ s.totalTax | number:'1.2-2' }}</td>
                  <td class="text-right font-bold text-white">₹{{ s.totalInvoiceValue | number:'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- HSN Summary Table (GSTR-1 Format) -->
        <h3 class="section-heading mt-4">HSN-Wise Summary (GSTR-1 Ready)</h3>
        <div class="glass-card table-card mt-2">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>HSN Code</th>
                  <th>Commodity Description</th>
                  <th class="text-center">UQC</th>
                  <th class="text-center">Total Qty</th>
                  <th class="text-right">Total Value</th>
                  <th class="text-right">Taxable Value</th>
                  <th class="text-right">CGST</th>
                  <th class="text-right">SGST</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let h of gstReport()?.hsnSummaries">
                  <td><span class="hsn-pill">{{ h.hsnCode }}</span></td>
                  <td>{{ h.description }}</td>
                  <td class="text-center font-mono">{{ h.uqc }}</td>
                  <td class="text-center font-bold">{{ h.totalQuantity }}</td>
                  <td class="text-right text-muted">₹{{ h.totalValue | number:'1.2-2' }}</td>
                  <td class="text-right font-bold">₹{{ h.taxableValue | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ h.centralTax | number:'1.2-2' }}</td>
                  <td class="text-right text-muted">₹{{ h.stateTax | number:'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reports-page {
      padding: 24px;
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 20px;
      gap: 16px;
    }

    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.25);
      color: #818cf8;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .pill-dot { width: 6px; height: 6px; background: #818cf8; border-radius: 50%; }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #f8fafc; margin: 0; }
    .page-subtitle { color: #94a3b8; font-size: 0.88rem; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 12px; }

    /* TABS BAR */
    .report-tabs-bar {
      display: flex;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      margin-bottom: 20px;
      overflow-x: auto;
    }

    .tab-btn {
      padding: 8px 16px;
      background: none;
      border: 1px solid transparent;
      border-radius: 8px;
      color: #94a3b8;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }

    .tab-btn:hover { background: rgba(255, 255, 255, 0.05); color: #fff; }
    .tab-btn.active {
      background: #4f46e5;
      border-color: #6366f1;
      color: #fff;
    }

    /* FILTER STRIP */
    .filter-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      flex-wrap: wrap;
      gap: 12px;
    }

    .date-range-inputs { display: flex; gap: 16px; align-items: center; }
    .input-item { display: flex; align-items: center; gap: 8px; font-size: 0.82rem; color: #cbd5e1; }
    .input-item .form-input {
      height: 32px;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      color: #fff;
      padding: 0 8px;
      font-size: 0.8rem;
    }

    .quick-presets { display: flex; gap: 8px; }
    .preset-btn {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      padding: 5px 12px;
      border-radius: 6px;
      font-size: 0.78rem;
      cursor: pointer;
    }
    .preset-btn:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }

    /* KPI STRIP */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }

    .kpi-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px;
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .kpi-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      font-weight: 700;
    }

    .bg-emerald { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .bg-blue { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .bg-purple { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
    .bg-amber { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }

    .kpi-lbl { font-size: 0.72rem; color: #94a3b8; font-weight: 500; }
    .kpi-val { font-size: 1.4rem; font-weight: 800; line-height: 1.2; margin: 2px 0; }
    .kpi-sub { font-size: 0.7rem; color: #64748b; }

    .kpi-split-row { display: flex; gap: 8px; font-size: 0.78rem; font-weight: 700; color: #cbd5e1; margin: 2px 0; }

    .text-emerald { color: #34d399; }
    .text-blue { color: #38bdf8; }
    .text-purple { color: #c084fc; }
    .text-amber { color: #fbbf24; }
    .text-danger { color: #ef4444; }

    /* TABLE */
    .table-card { border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); overflow: hidden; }
    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    .data-table th { padding: 12px 16px; background: rgba(15, 23, 42, 0.5); color: #94a3b8; font-weight: 600; text-align: left; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); vertical-align: middle; }

    .section-heading {
      font-size: 1.15rem;
      font-weight: 700;
      color: #cbd5e1;
      margin-bottom: 8px;
    }

    /* BRAND GRID */
    .brand-profit-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
      margin-top: 12px;
    }

    .brand-card {
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 16px;
    }

    .brand-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .brand-title { font-size: 1.1rem; font-weight: 700; color: #fff; }
    .margin-badge { background: rgba(16, 185, 129, 0.15); color: #34d399; font-weight: 700; font-size: 0.75rem; padding: 2px 8px; border-radius: 6px; }

    .brand-stats { display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem; margin-bottom: 10px; }
    .b-stat { display: flex; justify-content: space-between; color: #94a3b8; }
    .b-stat .val { color: #f1f5f9; }

    .margin-progress-bg { height: 6px; background: rgba(255, 255, 255, 0.1); border-radius: 3px; overflow: hidden; }
    .margin-progress-bar { height: 100%; background: linear-gradient(90deg, #10b981 0%, #38bdf8 100%); }

    /* VELOCITY TAB */
    .velocity-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }

    @media (max-width: 900px) {
      .velocity-grid { grid-template-columns: 1fr; }
    }

    .velocity-card {
      border-radius: 12px;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 18px;
    }

    .card-head-title {
      font-size: 1.1rem;
      font-weight: 700;
      color: #fff;
      margin: 0 0 16px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .sub-label { font-size: 0.75rem; color: #94a3b8; font-weight: normal; }

    .velocity-list { display: flex; flex-direction: column; gap: 14px; }
    .velocity-row { display: flex; flex-direction: column; gap: 6px; }

    .v-meta { display: flex; align-items: center; gap: 12px; }
    .size-chip-lg { background: #0f172a; border: 1px solid rgba(255, 255, 255, 0.15); color: #38bdf8; font-weight: 800; font-size: 0.9rem; padding: 4px 10px; border-radius: 6px; min-width: 44px; text-align: center; }
    .color-swatch-lg { width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.3); }

    .v-labels { display: flex; flex-direction: column; }
    .status-chip { font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 4px; }
    .status-chip.fast { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .status-chip.normal { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .status-chip.slow { background: rgba(239, 68, 68, 0.15); color: #f87171; }

    .share-badge { font-weight: 800; font-size: 0.85rem; color: #cbd5e1; }

    .progress-wrap { display: flex; align-items: center; gap: 8px; }
    .progress-fill { height: 8px; background: #6366f1; border-radius: 4px; transition: width 0.3s ease; }
    .progress-pct { font-size: 0.72rem; color: #94a3b8; min-width: 60px; }

    .slab-pill { background: rgba(168, 85, 247, 0.15); color: #c084fc; font-weight: 700; padding: 3px 8px; border-radius: 6px; font-size: 0.78rem; }
    .hsn-pill { background: #0f172a; border: 1px solid rgba(255, 255, 255, 0.15); color: #38bdf8; font-weight: 700; font-family: monospace; padding: 2px 8px; border-radius: 4px; }
    .badge-qty { background: rgba(56, 189, 248, 0.15); color: #38bdf8; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; }
    .brand-pill-sm { background: rgba(99, 102, 241, 0.12); color: #818cf8; padding: 1px 6px; border-radius: 4px; font-size: 0.7rem; font-weight: 600; }
    .size-pill-sm { background: #0f172a; color: #38bdf8; padding: 1px 6px; border-radius: 4px; font-size: 0.7rem; font-weight: 700; }

    @media print {
      .report-tabs-bar, .filter-strip, .header-actions { display: none !important; }
      body { background: #fff !important; color: #000 !important; }
    }
  `]
})
export class ClothReportsComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);

  activeTab: 'sales' | 'profit' | 'velocity' | 'gst' = 'sales';

  // Date filters
  salesFromDate = '';
  salesToDate = '';

  // Data signals
  dailySales = signal<ClothDailySalesReport | null>(null);
  profitReport = signal<ClothProfitMarginReport | null>(null);
  sizeColourReport = signal<ClothSizeColourPerformanceReport | null>(null);
  gstReport = signal<ClothApparelGstReport | null>(null);

  ngOnInit(): void {
    const today = new Date();
    this.salesToDate = today.toISOString().split('T')[0];
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(today.getDate() - 14);
    this.salesFromDate = twoWeeksAgo.toISOString().split('T')[0];

    this.loadDailySales();
    this.loadProfitMargin();
    this.loadSizeColour();
    this.loadGst();
  }

  switchTab(tab: 'sales' | 'profit' | 'velocity' | 'gst'): void {
    this.activeTab = tab;
  }

  setRange(days: number): void {
    const today = new Date();
    this.salesToDate = today.toISOString().split('T')[0];
    const past = new Date();
    past.setDate(today.getDate() - days);
    this.salesFromDate = past.toISOString().split('T')[0];
  }

  loadDailySales(): void {
    this.clothHubService.getDailySalesReport(this.salesFromDate, this.salesToDate).subscribe({
      next: (res) => {
        if (res.data) this.dailySales.set(res.data);
      }
    });
  }

  loadProfitMargin(): void {
    this.clothHubService.getProfitMarginReport(this.salesFromDate, this.salesToDate).subscribe({
      next: (res) => {
        if (res.data) this.profitReport.set(res.data);
      }
    });
  }

  loadSizeColour(): void {
    this.clothHubService.getSizeColourPerformanceReport(this.salesFromDate, this.salesToDate).subscribe({
      next: (res) => {
        if (res.data) this.sizeColourReport.set(res.data);
      }
    });
  }

  loadGst(): void {
    this.clothHubService.getApparelGstReport(this.salesFromDate, this.salesToDate).subscribe({
      next: (res) => {
        if (res.data) this.gstReport.set(res.data);
      }
    });
  }

  printReport(): void {
    window.print();
  }
}
