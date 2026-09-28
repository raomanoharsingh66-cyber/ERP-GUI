import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import {
  AiAssistantService,
  SmartPurchaseDashboard,
  SmartReorderRecommendation,
  DemandTrend,
  SupplierPerformance,
  CostTrendProduct,
  QuotationAnalysisResult,
  QuotationAnalysisRequest,
  AiChatResponse
} from '../../core/services/ai-assistant.service';
import { PurchasesService } from '../../core/services/purchases.service';
import { NotificationService } from '../../core/services/notification.service';
import { Supplier, CreatePurchaseOrderRequest } from '../../core/models/purchases.models';

interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
  suggestedFollowups?: string[];
  referencedProducts?: SmartReorderRecommendation[];
}

@Component({
  selector: 'app-smart-purchase-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="ai-assistant-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header glass-panel">
        <div class="header-content">
          <div class="header-badge">
            <span class="sparkle-icon">✨</span>
            <span class="badge-text">BizFlow AI Intelligence Engine</span>
          </div>
          <h1 class="page-title">Smart Purchase Assistant</h1>
          <p class="page-subtitle">
            Autonomous procurement advisory evaluating multi-warehouse inventory, consumption velocity, supplier lead times, and price variance grounded in live ERP transactions.
          </p>
        </div>

        <div class="header-actions">
          <button (click)="openChatDrawer()" class="btn btn-ai-chat pulse-subtle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Ask AI Assistant
          </button>

          <button (click)="setActiveTab('quotation')" class="btn btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 14l6-6m0 0l-6-6m6 6H3" />
            </svg>
            Quotation Analyzer
          </button>

          <button (click)="loadDashboard()" [disabled]="isLoading()" class="btn btn-secondary btn-icon" title="Refresh AI Insights">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4" [class.animate-spin]="isLoading()">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Section 1: Key AI Insights 9-Box KPI Grid -->
      <div class="kpi-grid">
        <!-- 1. Critical Stock -->
        <div class="kpi-card border-critical" (click)="filterByStatus('Critical')" [class.active]="statusFilter === 'Critical'">
          <div class="kpi-top">
            <span class="kpi-indicator dot-red"></span>
            <span class="kpi-label">Critical Stock</span>
            <span class="kpi-emoji">🔴</span>
          </div>
          <div class="kpi-value text-red">{{ dashboard()?.summaryKpis?.criticalStockCount || 0 }}</div>
          <div class="kpi-sub">Imminent stockout (&le; 3 days)</div>
        </div>

        <!-- 2. Low Stock -->
        <div class="kpi-card border-amber" (click)="filterByStatus('Low')" [class.active]="statusFilter === 'Low'">
          <div class="kpi-top">
            <span class="kpi-indicator dot-amber"></span>
            <span class="kpi-label">Low Stock Items</span>
            <span class="kpi-emoji">🟠</span>
          </div>
          <div class="kpi-value text-amber">{{ dashboard()?.summaryKpis?.lowStockCount || 0 }}</div>
          <div class="kpi-sub">Below reorder threshold</div>
        </div>

        <!-- 3. Healthy Stock -->
        <div class="kpi-card border-emerald" (click)="filterByStatus('Healthy')" [class.active]="statusFilter === 'Healthy'">
          <div class="kpi-top">
            <span class="kpi-indicator dot-emerald"></span>
            <span class="kpi-label">Healthy Stock</span>
            <span class="kpi-emoji">🟢</span>
          </div>
          <div class="kpi-value text-emerald">{{ dashboard()?.summaryKpis?.healthyStockCount || 0 }}</div>
          <div class="kpi-sub">Adequate lead-time coverage</div>
        </div>

        <!-- 4. Increasing Demand -->
        <div class="kpi-card border-indigo" (click)="setActiveTab('demand')">
          <div class="kpi-top">
            <span class="kpi-indicator dot-indigo"></span>
            <span class="kpi-label">Increasing Demand</span>
            <span class="kpi-emoji">📈</span>
          </div>
          <div class="kpi-value text-indigo">{{ dashboard()?.summaryKpis?.increasingDemandCount || 0 }}</div>
          <div class="kpi-sub">+10% sales acceleration</div>
        </div>

        <!-- 5. Decreasing Demand -->
        <div class="kpi-card border-slate" (click)="setActiveTab('demand')">
          <div class="kpi-top">
            <span class="kpi-indicator dot-slate"></span>
            <span class="kpi-label">Decreasing Demand</span>
            <span class="kpi-emoji">📉</span>
          </div>
          <div class="kpi-value text-slate">{{ dashboard()?.summaryKpis?.decreasingDemandCount || 0 }}</div>
          <div class="kpi-sub">Slowing consumption rate</div>
        </div>

        <!-- 6. Overstocked -->
        <div class="kpi-card border-purple" (click)="filterByStatus('Overstocked')" [class.active]="statusFilter === 'Overstocked'">
          <div class="kpi-top">
            <span class="kpi-indicator dot-purple"></span>
            <span class="kpi-label">Overstocked</span>
            <span class="kpi-emoji">⚠️</span>
          </div>
          <div class="kpi-value text-purple">{{ dashboard()?.summaryKpis?.overstockedCount || 0 }}</div>
          <div class="kpi-sub">Exceeds maximum ceiling</div>
        </div>

        <!-- 7. Cost Increase -->
        <div class="kpi-card border-rose" (click)="filterByCostIncrease()" [class.active]="filterCostIncrease">
          <div class="kpi-top">
            <span class="kpi-indicator dot-rose"></span>
            <span class="kpi-label">Cost Increasing</span>
            <span class="kpi-emoji">💰</span>
          </div>
          <div class="kpi-value text-rose">{{ dashboard()?.summaryKpis?.costIncreasingCount || 0 }}</div>
          <div class="kpi-sub">Vendor price hike detected</div>
        </div>

        <!-- 8. Delayed Suppliers -->
        <div class="kpi-card border-orange" (click)="setActiveTab('suppliers')">
          <div class="kpi-top">
            <span class="kpi-indicator dot-orange"></span>
            <span class="kpi-label">Delayed Suppliers</span>
            <span class="kpi-emoji">🚚</span>
          </div>
          <div class="kpi-value text-orange">{{ dashboard()?.summaryKpis?.delayedSuppliersCount || 0 }}</div>
          <div class="kpi-sub">&gt; 10 days delivery cycle</div>
        </div>

        <!-- 9. Recommended Purchases -->
        <div class="kpi-card border-cyan kpi-recommended" (click)="filterByStatus('All')">
          <div class="kpi-top">
            <span class="kpi-indicator dot-cyan"></span>
            <span class="kpi-label">Reorders Advised</span>
            <span class="kpi-emoji">💡</span>
          </div>
          <div class="kpi-value text-cyan">{{ dashboard()?.summaryKpis?.recommendedPurchasesCount || 0 }}</div>
          <div class="kpi-sub font-mono">Est: ₹{{ dashboard()?.estimatedTotalReorderCost | number:'1.0-0' }}</div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tabs-bar glass-panel">
        <div class="tabs-group">
          <button (click)="setActiveTab('reorders')" [class.active]="activeTab === 'reorders'" class="tab-button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Reorder Recommendations
            @if (dashboard()?.summaryKpis?.recommendedPurchasesCount) {
              <span class="tab-badge">{{ dashboard()!.summaryKpis.recommendedPurchasesCount }}</span>
            }
          </button>

          <button (click)="setActiveTab('demand')" [class.active]="activeTab === 'demand'" class="tab-button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
            </svg>
            Demand Trend Analyzer
          </button>

          <button (click)="setActiveTab('suppliers')" [class.active]="activeTab === 'suppliers'" class="tab-button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            Supplier Performance
          </button>

          <button (click)="setActiveTab('quotation')" [class.active]="activeTab === 'quotation'" class="tab-button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Quotation Analyzer
          </button>
        </div>

        <div class="search-box">
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="Search product, SKU, or supplier..."
            class="form-control-sm"
          />
        </div>
      </div>

      <!-- ================= TAB 1: SMART REORDER RECOMMENDATIONS ================= -->
      @if (activeTab === 'reorders') {
        <div class="tab-content animate-fade-in">
          <!-- Filter chips -->
          <div class="filters-row">
            <div class="filter-chips">
              <span class="filter-label">Filter:</span>
              <button (click)="filterByStatus('All')" [class.active]="statusFilter === 'All' && !filterCostIncrease" class="chip">All</button>
              <button (click)="filterByStatus('Critical')" [class.active]="statusFilter === 'Critical'" class="chip chip-red">🔴 Critical</button>
              <button (click)="filterByStatus('Low')" [class.active]="statusFilter === 'Low'" class="chip chip-amber">🟠 Low Stock</button>
              <button (click)="filterByStatus('Healthy')" [class.active]="statusFilter === 'Healthy'" class="chip chip-emerald">🟢 Healthy</button>
              <button (click)="filterByStatus('Overstocked')" [class.active]="statusFilter === 'Overstocked'" class="chip chip-purple">⚠️ Overstocked</button>
              <button (click)="filterByCostIncrease()" [class.active]="filterCostIncrease" class="chip chip-rose">💰 Cost Increase</button>
            </div>

            <div class="advisory-notice">
              <span class="notice-icon">🛡️</span>
              <span class="notice-text">All AI recommendations are advisory and require authorized human confirmation before purchase order creation.</span>
            </div>
          </div>

          <!-- Recommendations List -->
          @if (isLoading()) {
            <div class="loading-state glass-panel">
              <div class="spinner"></div>
              <span>Computing deterministic stock formulas & sales velocity...</span>
            </div>
          } @else if (filteredReorders.length === 0) {
            <div class="empty-state glass-panel">
              <span class="empty-icon">📦</span>
              <h3>No recommendations matching filter</h3>
              <p>Try clearing filters to view all catalog inventory levels.</p>
              <button (click)="filterByStatus('All')" class="btn btn-secondary btn-sm">Reset Filters</button>
            </div>
          } @else {
            <div class="recommendations-container">
              @for (rec of filteredReorders; track rec.productId) {
                <div class="recommendation-card glass-panel" [class.highlight-critical]="rec.stockHealthStatus === 'Critical'">
                  <!-- Top Bar -->
                  <div class="card-top">
                    <div class="product-identity">
                      <div class="product-meta">
                        <span class="badge" [ngClass]="getHealthBadgeClass(rec.stockHealthStatus)">
                          {{ rec.stockHealthStatus }}
                        </span>
                        <span class="badge badge-subtle">{{ rec.categoryName }}</span>
                        <span class="data-quality-badge" [ngClass]="getDataQualityClass(rec.dataQuality)" [title]="rec.explanationDetails.dataQualityNote">
                          Data Quality: {{ rec.dataQuality }}
                        </span>
                      </div>
                      <h2 class="product-name">{{ rec.productName }}</h2>
                      <span class="product-sku font-mono">SKU: {{ rec.sku }}</span>
                    </div>

                    <div class="recommendation-pill" [ngClass]="getRecommendationPillClass(rec.aiRecommendation)">
                      <span class="rec-label">AI Recommendation</span>
                      <span class="rec-action">{{ rec.aiRecommendation }}</span>
                    </div>
                  </div>

                  <!-- Metrics Strip (Section 1 & 7) -->
                  <div class="metrics-grid">
                    <!-- Stock -->
                    <div class="metric-box">
                      <span class="metric-label">Current Stock</span>
                      <span class="metric-val font-mono">{{ rec.currentStock }} {{ rec.unitOfMeasure }}</span>
                      <span class="metric-sub">Avail: {{ rec.availableStock }} | Res: {{ rec.reservedStock }}</span>
                    </div>

                    <!-- Consumption Velocity -->
                    <div class="metric-box">
                      <span class="metric-label">Avg Sales Velocity</span>
                      <span class="metric-val font-mono">{{ rec.averageDailySales }} {{ rec.unitOfMeasure }}/d</span>
                      <span class="metric-sub">~{{ rec.averageMonthlySales }} {{ rec.unitOfMeasure }}/mo ({{ formatPct(rec.salesTrendPercentage) }})</span>
                    </div>

                    <!-- Lead Time & Stockout Horizon -->
                    <div class="metric-box">
                      <span class="metric-label">Stockout In</span>
                      <span class="metric-val font-mono" [class.text-red]="rec.estimatedDaysUntilStockout <= 7" [class.text-amber]="rec.estimatedDaysUntilStockout > 7 && rec.estimatedDaysUntilStockout <= 15">
                        {{ rec.estimatedDaysUntilStockout > 365 ? '> 1 Year' : (rec.estimatedDaysUntilStockout | number:'1.0-0') + ' Days' }}
                      </span>
                      <span class="metric-sub">Lead Time: {{ rec.supplierLeadTimeDays }} Days</span>
                    </div>

                    <!-- Recommended Qty -->
                    <div class="metric-box highlight-box">
                      <span class="metric-label">Recommended Purchase</span>
                      <span class="metric-val font-mono font-bold text-cyan">
                        {{ rec.recommendedPurchaseQuantity > 0 ? (rec.recommendedPurchaseQuantity | number:'1.0-0') : '0' }} {{ rec.unitOfMeasure }}
                      </span>
                      <span class="metric-sub">Safety Buffer: {{ rec.safetyStock }} {{ rec.unitOfMeasure }}</span>
                    </div>

                    <!-- Pricing & Supplier -->
                    <div class="metric-box">
                      <span class="metric-label">Preferred Supplier</span>
                      <span class="metric-val text-primary font-medium truncate" [title]="rec.preferredSupplierName">
                        {{ rec.preferredSupplierName }}
                      </span>
                      <span class="metric-sub font-mono">
                        Last: ₹{{ rec.lastPurchasePrice | number:'1.2-2' }} | Avg: ₹{{ rec.averageHistoricalPrice | number:'1.2-2' }}
                      </span>
                    </div>
                  </div>

                  <!-- Reason For Recommendation (Section 2, 7 & 8) -->
                  <div class="reason-banner">
                    <div class="reason-header">
                      <span class="reason-icon">💡</span>
                      <span class="reason-title">AI Grounded Reason:</span>
                    </div>
                    <p class="reason-text">{{ rec.reasonForRecommendation }}</p>
                  </div>

                  <!-- Action Buttons (Section 7) -->
                  <div class="card-actions">
                    <div class="actions-left">
                      <button (click)="openExplainModal(rec)" class="btn btn-secondary btn-sm" title="Inspect full formula and assumptions">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Why this recommendation?
                      </button>

                      <button (click)="openQuotationAnalyzerForProduct(rec)" class="btn btn-secondary btn-sm" title="Compare supplier quotes for this item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 14l6-6m0 0l-6-6m6 6H3" />
                        </svg>
                        View Supplier Quotations
                      </button>

                      <button (click)="openWarehouseStocks(rec)" class="btn btn-secondary btn-sm" title="View multi-warehouse breakdown">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
                        </svg>
                        Stock Breakdown
                      </button>
                    </div>

                    <div class="actions-right">
                      <button (click)="ignoreRecommendation(rec)" class="btn btn-ghost btn-sm" title="Dismiss advice temporarily">
                        Ignore
                      </button>

                      <button (click)="openCreatePOModal(rec)" class="btn btn-primary btn-sm" [disabled]="rec.recommendedPurchaseQuantity <= 0 && rec.stockHealthStatus === 'Healthy'">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Create Purchase Request
                      </button>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }

      <!-- ================= TAB 2: DEMAND TREND ANALYZER ================= -->
      @if (activeTab === 'demand') {
        <div class="tab-content animate-fade-in">
          <div class="glass-panel p-4 mb-4">
            <h2 class="text-base font-bold text-primary mb-1">Consumption Velocity & Historical Sales Shift</h2>
            <p class="text-xs text-muted">
              AI compares 30-day trailing windows against previous 30-day and multi-month consumption to isolate trend accelerations, demand spikes, and drops.
            </p>
          </div>

          <div class="glass-panel table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Product / SKU</th>
                  <th>Category</th>
                  <th class="text-right">Last 7d</th>
                  <th class="text-right">Last 30d</th>
                  <th class="text-right">Prev 30d</th>
                  <th class="text-right">30d Growth</th>
                  <th class="text-right">Daily Velocity</th>
                  <th class="text-center">Trend Signal</th>
                  <th>Analysis Summary</th>
                </tr>
              </thead>
              <tbody>
                @if (filteredDemandTrends.length === 0) {
                  <tr>
                    <td colspan="9" class="text-center py-8 text-muted">No sales demand trends found.</td>
                  </tr>
                } @else {
                  @for (trend of filteredDemandTrends; track trend.productId) {
                    <tr>
                      <td>
                        <span class="font-bold text-primary block">{{ trend.productName }}</span>
                        <span class="font-mono text-xs text-muted">{{ trend.sku }}</span>
                      </td>
                      <td>
                        <span class="badge badge-subtle">{{ trend.categoryName }}</span>
                      </td>
                      <td class="text-right font-mono">{{ trend.last7DaysQty }} {{ trend.unitOfMeasure }}</td>
                      <td class="text-right font-mono font-medium">{{ trend.last30DaysQty }} {{ trend.unitOfMeasure }}</td>
                      <td class="text-right font-mono text-muted">{{ trend.previous30DaysQty }} {{ trend.unitOfMeasure }}</td>
                      <td class="text-right font-mono font-bold" [ngClass]="getGrowthColorClass(trend.growthRate30DaysPercentage)">
                        {{ formatPct(trend.growthRate30DaysPercentage) }}
                      </td>
                      <td class="text-right font-mono text-cyan">{{ trend.salesVelocityPerDay }} /day</td>
                      <td class="text-center">
                        <span class="badge" [ngClass]="getTrendBadgeClass(trend.trendDirection)">
                          {{ trend.trendDirection }}
                        </span>
                      </td>
                      <td class="text-xs text-secondary" style="max-width: 320px;">
                        {{ trend.trendDescription }}
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ================= TAB 3: SUPPLIER PERFORMANCE DIRECTORY ================= -->
      @if (activeTab === 'suppliers') {
        <div class="tab-content animate-fade-in">
          <div class="glass-panel p-4 mb-4">
            <h2 class="text-base font-bold text-primary mb-1">Vendor Fulfillment Reliability & Price History</h2>
            <p class="text-xs text-muted">
              Evaluates purchase orders, goods receipts (GRN), delivery timeliness, rejection ratios, and unit price volatility. Unsupported subjective ratings are excluded.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (supplier of filteredSuppliers; track supplier.supplierId) {
              <div class="supplier-card glass-panel" [class.border-warning]="supplier.hasLongDeliveryTimes">
                <div class="supplier-header">
                  <div>
                    <h3 class="supplier-title">{{ supplier.supplierName }}</h3>
                    <span class="font-mono text-xs text-muted">{{ supplier.supplierCode }}</span>
                  </div>
                  @if (supplier.hasLongDeliveryTimes) {
                    <span class="badge badge-amber" title="Average delivery exceeds 10 days or compliance < 80%">
                      🚚 Delayed Delivery Alert
                    </span>
                  }
                </div>

                <div class="supplier-stats-grid">
                  <div class="s-stat">
                    <span class="s-label">On-Time Delivery</span>
                    <span class="s-val font-mono" [class.text-emerald]="supplier.onTimeDeliveryPercentage >= 90" [class.text-amber]="supplier.onTimeDeliveryPercentage < 90">
                      {{ supplier.onTimeDeliveryPercentage | number:'1.0-1' }}%
                    </span>
                  </div>

                  <div class="s-stat">
                    <span class="s-label">Avg Lead Time</span>
                    <span class="s-val font-mono">{{ supplier.averageDeliveryDays | number:'1.0-1' }} Days</span>
                  </div>

                  <div class="s-stat">
                    <span class="s-label">Rejection Rate</span>
                    <span class="s-val font-mono" [class.text-red]="supplier.rejectionPercentage > 3">
                      {{ supplier.rejectionPercentage | number:'1.0-1' }}%
                    </span>
                  </div>

                  <div class="s-stat">
                    <span class="s-label">Price Stability</span>
                    <span class="s-val font-mono text-indigo">{{ supplier.priceConsistency }}</span>
                  </div>
                </div>

                <div class="supplier-spend-bar">
                  <span>Total Purchases: <strong class="text-primary">{{ supplier.totalPurchaseOrdersCount }} orders</strong></span>
                  <span class="font-mono">₹{{ supplier.totalSpendAmount | number:'1.0-0' }}</span>
                </div>

                <p class="supplier-narrative">{{ supplier.performanceSummary }}</p>

                @if (supplier.recentQualityNotes.length > 0) {
                  <div class="quality-issues-box">
                    <span class="quality-title">Inspection Rejection Notes:</span>
                    <ul class="quality-list">
                      @for (note of supplier.recentQualityNotes; track note) {
                        <li>&bull; {{ note }}</li>
                      }
                    </ul>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- ================= TAB 4: AI QUOTATION ANALYZER ================= -->
      @if (activeTab === 'quotation') {
        <div class="tab-content animate-fade-in">
          <div class="quotation-analyzer-layout">
            <!-- Left Form Panel -->
            <div class="analyzer-form glass-panel">
              <div class="form-header">
                <span class="sparkle-icon">⚖️</span>
                <div>
                  <h2 class="text-base font-bold text-primary">Supplier Quotation Comparator</h2>
                  <p class="text-xs text-muted">Input quotation specifics to benchmark against historical ERP costs and lead times.</p>
                </div>
              </div>

              <form (ngSubmit)="analyzeQuotation()" class="mt-4 flex flex-col gap-3">
                <div class="form-group">
                  <label class="form-label">Select Catalog Product <span class="required">*</span></label>
                  <select [(ngModel)]="quoteRequest.productId" (ngModelChange)="onQuotationProductSelect()" name="qprod" class="form-control" required>
                    <option value="">-- Choose Product --</option>
                    @for (rec of reorders(); track rec.productId) {
                      <option [value]="rec.productId">{{ rec.productName }} ({{ rec.sku }})</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Supplier / Vendor Name <span class="required">*</span></label>
                  <input type="text" [(ngModel)]="quoteRequest.supplierName" name="qsupp" class="form-control" placeholder="e.g. Jindal Steel Traders" required />
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="form-group">
                    <label class="form-label">Quoted Quantity <span class="required">*</span></label>
                    <input type="number" [(ngModel)]="quoteRequest.quotedQuantity" name="qqty" class="form-control font-mono" min="1" required />
                  </div>

                  <div class="form-group">
                    <label class="form-label">Unit Price (₹) <span class="required">*</span></label>
                    <input type="number" [(ngModel)]="quoteRequest.quotedUnitPrice" name="qprice" class="form-control font-mono" step="0.01" min="0" required />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="form-group">
                    <label class="form-label">Discount (%)</label>
                    <input type="number" [(ngModel)]="quoteRequest.discountPercentage" name="qdisc" class="form-control font-mono" min="0" max="100" />
                  </div>

                  <div class="form-group">
                    <label class="form-label">GST / Tax (%)</label>
                    <input type="number" [(ngModel)]="quoteRequest.taxPercentage" name="qtax" class="form-control font-mono" min="0" max="100" />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="form-group">
                    <label class="form-label">Quoted Lead Time (Days)</label>
                    <input type="number" [(ngModel)]="quoteRequest.quotedLeadTimeDays" name="qlead" class="form-control font-mono" min="1" />
                  </div>

                  <div class="form-group">
                    <label class="form-label">Payment Terms</label>
                    <input type="text" [(ngModel)]="quoteRequest.paymentTerms" name="qterms" class="form-control" placeholder="e.g. Net 30 Days / Advance" />
                  </div>
                </div>

                <button type="submit" [disabled]="isAnalyzingQuote()" class="btn btn-primary mt-2">
                  <span class="sparkle-icon">✨</span>
                  {{ isAnalyzingQuote() ? 'Analyzing ERP Baseline...' : 'Analyze Quotation with AI' }}
                </button>
              </form>
            </div>

            <!-- Right Results Panel -->
            <div class="analyzer-results">
              @if (isAnalyzingQuote()) {
                <div class="loading-state glass-panel">
                  <div class="spinner"></div>
                  <span>Benchmarking quotation against ERP purchase ledger...</span>
                </div>
              } @else if (quotationResult) {
                <div class="result-card glass-panel animate-fade-in">
                  <div class="result-header">
                    <div>
                      <span class="badge" [ngClass]="getQuoteAssessmentBadgeClass(quotationResult.priceAssessment)">
                        {{ quotationResult.priceAssessment }}
                      </span>
                      <h2 class="text-xl font-bold text-primary mt-1">{{ quotationResult.productName }}</h2>
                      <span class="text-xs text-muted">Vendor: <strong class="text-secondary">{{ quotationResult.supplierName }}</strong></span>
                    </div>

                    <div class="text-right">
                      <span class="text-xs text-muted block">Quoted Net Unit Rate</span>
                      <span class="text-2xl font-bold font-mono text-cyan">₹{{ quotationResult.quotedNetUnitPrice | number:'1.2-2' }}</span>
                      <span class="text-xs block" [ngClass]="quotationResult.priceVariancePercentage > 0 ? 'text-red' : 'text-emerald'">
                        {{ formatPct(quotationResult.priceVariancePercentage) }} vs Historical Avg
                      </span>
                    </div>
                  </div>

                  <!-- Key Flag Pills -->
                  <div class="flags-bar">
                    @for (flag of quotationResult.keyFlags; track flag) {
                      <span class="flag-pill">⚠️ {{ flag }}</span>
                    }
                  </div>

                  <!-- Comparison Grid -->
                  <div class="benchmark-grid">
                    <div class="b-box">
                      <span class="b-label">Quoted Gross Price</span>
                      <span class="b-val font-mono">₹{{ quotationResult.quotedGrossPrice | number:'1.2-2' }}</span>
                    </div>

                    <div class="b-box">
                      <span class="b-label">Historical Average</span>
                      <span class="b-val font-mono">₹{{ quotationResult.historicalAveragePrice | number:'1.2-2' }}</span>
                    </div>

                    <div class="b-box">
                      <span class="b-label">Last Purchase Price</span>
                      <span class="b-val font-mono">₹{{ quotationResult.lastPurchasePrice | number:'1.2-2' }}</span>
                    </div>

                    <div class="b-box">
                      <span class="b-label">Total Quoted Cost (w/ Tax)</span>
                      <span class="b-val font-mono text-emerald">₹{{ quotationResult.totalEstimatedCost | number:'1.2-2' }}</span>
                    </div>
                  </div>

                  <!-- AI Explanation (Section 6) -->
                  <div class="ai-assessment-box">
                    <div class="ai-box-title">
                      <span class="sparkle-icon">💡</span>
                      AI Quotation Evaluation:
                    </div>
                    <p class="ai-box-text">{{ quotationResult.aiExplanation }}</p>
                    <p class="ai-box-sub">
                      <strong>Lead Time Assessment:</strong> {{ quotationResult.leadTimeAssessment }}<br>
                      <strong>Payment Terms:</strong> {{ quotationResult.paymentTermsAssessment }}
                    </p>
                  </div>

                  <!-- Alternative Historical Suppliers -->
                  @if (quotationResult.alternativeSuppliers.length > 0) {
                    <div class="alt-suppliers-section">
                      <h4 class="alt-title">Alternative Historical Vendors for this Product:</h4>
                      <table class="data-table">
                        <thead>
                          <tr>
                            <th>Supplier</th>
                            <th class="text-right">Last Price</th>
                            <th class="text-right">Avg Price</th>
                            <th class="text-right">Lead Time</th>
                            <th class="text-right">On-Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (alt of quotationResult.alternativeSuppliers; track alt.supplierId) {
                            <tr>
                              <td class="font-medium">{{ alt.supplierName }}</td>
                              <td class="text-right font-mono">₹{{ alt.lastPriceGiven | number:'1.2-2' }}</td>
                              <td class="text-right font-mono">₹{{ alt.averagePriceGiven | number:'1.2-2' }}</td>
                              <td class="text-right font-mono">~{{ alt.averageLeadTimeDays }}d</td>
                              <td class="text-right font-mono text-emerald">{{ alt.onTimeDeliveryRate }}%</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }

                  <div class="text-xs text-muted text-center pt-2 border-t border-subtle">
                    * Transparent comparison engine: Final vendor selection rests with authorized purchase manager.
                  </div>
                </div>
              } @else {
                <div class="empty-results glass-panel">
                  <span class="empty-icon">⚖️</span>
                  <h3>No Quotation Analyzed Yet</h3>
                  <p>Select a product and input quotation parameters on the left to trigger the comparison engine.</p>
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- ================= "WHY THIS RECOMMENDATION?" MODAL ================= -->
      @if (selectedExplainRec) {
        <div class="modal-overlay animate-fade-in" (click)="closeExplainModal()">
          <div class="modal-dialog-large glass-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div>
                <div class="flex items-center gap-2">
                  <span class="sparkle-icon">🔍</span>
                  <h2 class="modal-title">Explainable AI: {{ selectedExplainRec.productName }}</h2>
                </div>
                <span class="text-xs text-muted">Complete transparent breakdown of deterministic formulas, historical windows, and safety assumptions.</span>
              </div>
              <button (click)="closeExplainModal()" class="close-btn">&times;</button>
            </div>

            <div class="modal-body">
              <!-- Top Summary Strip -->
              <div class="grid grid-cols-4 gap-3 mb-4">
                <div class="kpi-mini glass-panel">
                  <span class="kpi-mini-label">Current Physical</span>
                  <span class="kpi-mini-val font-mono">{{ selectedExplainRec.currentStock }} {{ selectedExplainRec.unitOfMeasure }}</span>
                </div>
                <div class="kpi-mini glass-panel">
                  <span class="kpi-mini-label">Available Stock</span>
                  <span class="kpi-mini-val font-mono text-cyan">{{ selectedExplainRec.availableStock }} {{ selectedExplainRec.unitOfMeasure }}</span>
                </div>
                <div class="kpi-mini glass-panel">
                  <span class="kpi-mini-label">Reorder Level</span>
                  <span class="kpi-mini-val font-mono">{{ selectedExplainRec.reorderLevel }} {{ selectedExplainRec.unitOfMeasure }}</span>
                </div>
                <div class="kpi-mini glass-panel">
                  <span class="kpi-mini-label">Advised Order</span>
                  <span class="kpi-mini-val font-mono text-emerald font-bold">
                    {{ selectedExplainRec.recommendedPurchaseQuantity }} {{ selectedExplainRec.unitOfMeasure }}
                  </span>
                </div>
              </div>

              <!-- Formula Box -->
              <div class="explain-box mb-4">
                <h4 class="explain-box-title">Mathematical Formula Applied:</h4>
                <div class="formula-code font-mono">
                  Recommended Quantity = Expected Demand During Lead Time + Safety Stock - Available Stock - Incoming Stock
                </div>
                <div class="formula-math font-mono mt-2 text-xs text-secondary">
                  = {{ selectedExplainRec.expectedDemandDuringLeadTime }} + {{ selectedExplainRec.safetyStock }} - {{ selectedExplainRec.availableStock }} - {{ selectedExplainRec.incomingStock }}
                  = <strong class="text-cyan">{{ selectedExplainRec.recommendedPurchaseQuantity }} {{ selectedExplainRec.unitOfMeasure }}</strong>
                </div>
              </div>

              <!-- Step Breakdown -->
              <div class="grid grid-cols-2 gap-4 mb-4">
                <div class="explain-subbox">
                  <h5 class="subbox-title">1. Expected Demand During Lead Time</h5>
                  <p class="font-mono text-xs text-primary">{{ selectedExplainRec.explanationDetails.expectedDemandFormula }}</p>
                  <span class="text-xs text-muted block mt-1">Average daily sales ({{ selectedExplainRec.averageDailySales }}) multiplied by vendor fulfillment timeline ({{ selectedExplainRec.supplierLeadTimeDays }} days).</span>
                </div>

                <div class="explain-subbox">
                  <h5 class="subbox-title">2. Safety Stock Buffer</h5>
                  <p class="font-mono text-xs text-primary">{{ selectedExplainRec.explanationDetails.safetyStockFormula }}</p>
                  <span class="text-xs text-muted block mt-1">Configured 7-day reserve buffer protecting against delivery delays or unexpected customer sales surges.</span>
                </div>
              </div>

              <!-- Data Points & Assumptions -->
              <div class="grid grid-cols-2 gap-4 mb-4">
                <div class="explain-subbox">
                  <h5 class="subbox-title">ERP Data Points Evaluated</h5>
                  <ul class="text-xs text-secondary space-y-1">
                    @for (dp of selectedExplainRec.explanationDetails.dataPointsConsidered; track dp) {
                      <li>&bull; {{ dp }}</li>
                    }
                  </ul>
                </div>

                <div class="explain-subbox">
                  <h5 class="subbox-title">Underlying System Assumptions</h5>
                  <ul class="text-xs text-secondary space-y-1">
                    @for (asm of selectedExplainRec.explanationDetails.assumptions; track asm) {
                      <li>&bull; {{ asm }}</li>
                    }
                  </ul>
                </div>
              </div>

              <div class="bg-surface-elevated p-3 rounded-lg border border-subtle text-xs">
                <span class="font-bold text-cyan block mb-0.5">Recommended Action:</span>
                <span class="text-secondary">{{ selectedExplainRec.explanationDetails.recommendedAction }}</span>
              </div>
            </div>

            <div class="modal-footer">
              <button (click)="closeExplainModal()" class="btn btn-secondary">Close</button>
              <button (click)="openCreatePOModal(selectedExplainRec); closeExplainModal();" class="btn btn-primary" [disabled]="selectedExplainRec.recommendedPurchaseQuantity <= 0">
                Proceed to Create PO
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ================= WAREHOUSE STOCK MODAL ================= -->
      @if (selectedWarehouseRec) {
        <div class="modal-overlay animate-fade-in" (click)="selectedWarehouseRec = null">
          <div class="modal-dialog glass-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div>
                <h2 class="modal-title">Warehouse Stock: {{ selectedWarehouseRec.productName }}</h2>
                <span class="text-xs text-muted">SKU: {{ selectedWarehouseRec.sku }} &bull; Total: {{ selectedWarehouseRec.currentStock }} {{ selectedWarehouseRec.unitOfMeasure }}</span>
              </div>
              <button (click)="selectedWarehouseRec = null" class="close-btn">&times;</button>
            </div>

            <div class="modal-body">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Warehouse Location</th>
                    <th class="text-right">On Hand</th>
                    <th class="text-right">Reserved</th>
                    <th class="text-right">Available</th>
                  </tr>
                </thead>
                <tbody>
                  @for (wh of selectedWarehouseRec.warehouseStocks; track wh.warehouseId) {
                    <tr>
                      <td class="font-medium">{{ wh.warehouseName }}</td>
                      <td class="text-right font-mono">{{ wh.quantityOnHand }}</td>
                      <td class="text-right font-mono text-muted">{{ wh.quantityReserved }}</td>
                      <td class="text-right font-mono font-bold text-emerald">{{ wh.quantityAvailable }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="modal-footer">
              <button (click)="selectedWarehouseRec = null" class="btn btn-secondary">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- ================= CREATE PURCHASE ORDER MODAL (PRE-FILLED) ================= -->
      @if (showCreatePOModal && activePOProduct) {
        <div class="modal-overlay animate-fade-in" (click)="closeCreatePOModal()">
          <div class="modal-dialog-large glass-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div>
                <div class="flex items-center gap-2">
                  <span class="sparkle-icon">✨</span>
                  <h2 class="modal-title">Generate Official Purchase Order</h2>
                </div>
                <span class="text-xs text-muted">Pre-filled with AI recommendations. Confirm and approve order parameters below.</span>
              </div>
              <button (click)="closeCreatePOModal()" class="close-btn">&times;</button>
            </div>

            <form (ngSubmit)="submitPO()" class="modal-form">
              <div class="form-grid-inner mb-4">
                <div class="form-group">
                  <label class="form-label">Vendor / Supplier <span class="required">*</span></label>
                  <select [(ngModel)]="poSupplierId" name="posupp" required class="form-control">
                    <option value="">-- Choose Vendor --</option>
                    @for (s of suppliers(); track s.id) {
                      <option [value]="s.id">{{ s.name }} ({{ s.supplierCode }})</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Target Warehouse <span class="required">*</span></label>
                  <select [(ngModel)]="poWarehouseId" name="powh" required class="form-control">
                    <option value="">-- Choose Warehouse --</option>
                    @for (w of warehouses; track w.id) {
                      <option [value]="w.id">{{ w.name }} ({{ w.code }})</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Order Date</label>
                  <input type="date" [(ngModel)]="poOrderDate" name="pood" class="form-control" />
                </div>

                <div class="form-group">
                  <label class="form-label">Expected Delivery Date</label>
                  <input type="date" [(ngModel)]="poDeliveryDate" name="podd" class="form-control" />
                </div>
              </div>

              <!-- Line item -->
              <div class="po-lines-section mb-4">
                <h4 class="text-xs font-bold uppercase text-muted mb-2">Reorder Item</h4>
                <div class="glass-panel p-3 flex justify-between items-center">
                  <div>
                    <span class="font-bold text-primary block">{{ activePOProduct.productName }}</span>
                    <span class="font-mono text-xs text-muted">SKU: {{ activePOProduct.sku }} &bull; Current Available: {{ activePOProduct.availableStock }} {{ activePOProduct.unitOfMeasure }}</span>
                  </div>

                  <div class="flex items-center gap-4">
                    <div>
                      <label class="text-xs text-muted block">Order Qty:</label>
                      <input type="number" [(ngModel)]="poQuantity" name="poqty" class="form-control font-mono text-sm w-28" min="1" required />
                    </div>

                    <div>
                      <label class="text-xs text-muted block">Unit Price (₹):</label>
                      <input type="number" [(ngModel)]="poUnitPrice" name="poprice" class="form-control font-mono text-sm w-28" step="0.01" min="0" required />
                    </div>

                    <div class="text-right">
                      <label class="text-xs text-muted block">Line Total:</label>
                      <span class="font-mono font-bold text-cyan">₹{{ (poQuantity * poUnitPrice) | number:'1.2-2' }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-group mb-4">
                <label class="form-label">Procurement Instructions / AI Note</label>
                <input type="text" [(ngModel)]="poNotes" name="ponotes" class="form-control" placeholder="e.g. AI Reorder Assistant advisory reorder" />
              </div>

              <div class="modal-actions">
                <button type="button" (click)="closeCreatePOModal()" class="btn btn-secondary">Cancel</button>
                <button type="submit" [disabled]="isSubmittingPO" class="btn btn-primary">
                  {{ isSubmittingPO ? 'Submitting PO...' : 'Approve & Issue Purchase Order' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ================= CONVERSATIONAL AI CHAT DRAWER (SECTION 9) ================= -->
      @if (showChatDrawer) {
        <div class="chat-overlay animate-fade-in" (click)="closeChatDrawer()">
          <div class="chat-drawer glass-panel" (click)="$event.stopPropagation()">
            <div class="chat-header">
              <div class="flex items-center gap-2">
                <div class="ai-avatar">✨</div>
                <div>
                  <h3 class="chat-title">AI Procurement Chat</h3>
                  <span class="chat-status">Multi-tenant grounded in your ERP data</span>
                </div>
              </div>
              <button (click)="closeChatDrawer()" class="close-btn">&times;</button>
            </div>

            <!-- Messages Area -->
            <div class="chat-messages" #chatScroll>
              @for (msg of chatMessages; track $index) {
                <div class="chat-bubble-container" [class.user-msg]="msg.sender === 'user'" [class.ai-msg]="msg.sender === 'ai'">
                  @if (msg.sender === 'ai') {
                    <div class="msg-avatar">✨</div>
                  }
                  <div class="chat-bubble">
                    <div class="bubble-content" [innerHTML]="formatMarkdown(msg.text)"></div>
                    <span class="msg-time">{{ msg.timestamp | date:'shortTime' }}</span>

                    <!-- Followup prompt chips -->
                    @if (msg.suggestedFollowups && msg.suggestedFollowups.length > 0) {
                      <div class="followup-chips">
                        @for (chip of msg.suggestedFollowups; track chip) {
                          <button (click)="sendQuery(chip)" class="chip-button">
                            {{ chip }}
                          </button>
                        }
                      </div>
                    }

                    <!-- Referenced product cards inside chat -->
                    @if (msg.referencedProducts && msg.referencedProducts.length > 0) {
                      <div class="chat-product-cards">
                        @for (prod of msg.referencedProducts; track prod.productId) {
                          <div class="chat-prod-card">
                            <div class="flex justify-between items-start">
                              <span class="font-bold text-xs text-primary">{{ prod.productName }}</span>
                              <span class="badge badge-sm" [ngClass]="getHealthBadgeClass(prod.stockHealthStatus)">{{ prod.stockHealthStatus }}</span>
                            </div>
                            <div class="text-xs text-secondary mt-1">
                              Stock: <strong class="font-mono">{{ prod.availableStock }} {{ prod.unitOfMeasure }}</strong> &bull; Reorder: <strong class="font-mono text-cyan">{{ prod.recommendedPurchaseQuantity }}</strong>
                            </div>
                            <button (click)="openCreatePOModal(prod); closeChatDrawer();" class="btn btn-primary btn-xs mt-2 w-full">
                              Quick Reorder
                            </button>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              @if (isChatLoading) {
                <div class="chat-bubble-container ai-msg">
                  <div class="msg-avatar">✨</div>
                  <div class="chat-bubble">
                    <div class="typing-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              }
            </div>

            <!-- Suggested Starter Questions -->
            <div class="chat-starters">
              <span class="text-xs text-muted block mb-1">Suggested inquiries:</span>
              <div class="starter-chips">
                <button (click)="sendQuery('Which products are running low?')" class="chip-button-sm">Which products are running low?</button>
                <button (click)="sendQuery('What should I purchase this week?')" class="chip-button-sm">What should I purchase this week?</button>
                <button (click)="sendQuery('Which products have increasing demand?')" class="chip-button-sm">Products with increasing demand?</button>
                <button (click)="sendQuery('Show products whose purchase price increased recently.')" class="chip-button-sm">Recent price increases?</button>
                <button (click)="sendQuery('Which suppliers gave better prices historically?')" class="chip-button-sm">Best historical suppliers?</button>
                <button (click)="sendQuery('Show products that may become out of stock within 10 days.')" class="chip-button-sm">Stockout in 10 days?</button>
              </div>
            </div>

            <!-- Input Bar -->
            <form (ngSubmit)="submitChatInput()" class="chat-input-form">
              <input
                type="text"
                [(ngModel)]="chatInput"
                name="chatText"
                placeholder="Ask about inventory, demand trends, or supplier rates..."
                class="form-control"
                [disabled]="isChatLoading"
                required
              />
              <button type="submit" [disabled]="isChatLoading || !chatInput.trim()" class="btn btn-primary btn-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .ai-assistant-page {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Page Header */
    .page-header {
      padding: 1.5rem;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1.5rem;
      border-radius: 16px;
      border: 1px solid var(--border-subtle);
      background: linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.9) 100%);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    }
    .header-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.25rem 0.65rem;
      border-radius: 20px;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.3);
      color: #a5b4fc;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      margin-bottom: 0.5rem;
    }
    .page-title {
      font-family: var(--font-heading);
      font-size: 1.85rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
      margin-bottom: 0.35rem;
    }
    .page-subtitle {
      color: var(--text-secondary);
      font-size: 0.875rem;
      max-width: 800px;
      line-height: 1.5;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-shrink: 0;
    }

    .btn-ai-chat {
      background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
      color: #ffffff;
      font-weight: 600;
      box-shadow: 0 4px 16px rgba(168, 85, 247, 0.4);
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      border-radius: 8px;
      padding: 0.6rem 1rem;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-ai-chat:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(168, 85, 247, 0.6);
    }
    .pulse-subtle {
      animation: pulse-glow 3s infinite;
    }
    @keyframes pulse-glow {
      0%, 100% { box-shadow: 0 4px 16px rgba(168, 85, 247, 0.4); }
      50% { box-shadow: 0 4px 24px rgba(99, 102, 241, 0.7); }
    }

    /* 9-Box KPI Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 0.75rem;
    }
    .kpi-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 0.85rem;
      cursor: pointer;
      transition: all var(--transition-fast);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .kpi-card:hover {
      transform: translateY(-2px);
      background: var(--bg-surface-elevated);
      border-color: rgba(255, 255, 255, 0.2);
    }
    .kpi-card.active {
      border-color: #6366f1;
      background: rgba(99, 102, 241, 0.12);
      box-shadow: 0 0 16px rgba(99, 102, 241, 0.25);
    }
    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .kpi-label {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .kpi-value {
      font-size: 1.5rem;
      font-weight: 800;
      line-height: 1.1;
      font-family: var(--font-heading);
    }
    .kpi-sub {
      font-size: 0.68rem;
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .kpi-recommended {
      background: linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(99, 102, 241, 0.15) 100%);
      border-color: rgba(6, 182, 212, 0.4);
    }

    .dot-red { width: 6px; height: 6px; border-radius: 50%; background: #ef4444; }
    .dot-amber { width: 6px; height: 6px; border-radius: 50%; background: #f59e0b; }
    .dot-emerald { width: 6px; height: 6px; border-radius: 50%; background: #10b981; }
    .dot-indigo { width: 6px; height: 6px; border-radius: 50%; background: #818cf8; }
    .dot-slate { width: 6px; height: 6px; border-radius: 50%; background: #94a3b8; }
    .dot-purple { width: 6px; height: 6px; border-radius: 50%; background: #c084fc; }
    .dot-rose { width: 6px; height: 6px; border-radius: 50%; background: #f43f5e; }
    .dot-orange { width: 6px; height: 6px; border-radius: 50%; background: #fb923c; }
    .dot-cyan { width: 6px; height: 6px; border-radius: 50%; background: #06b6d4; }

    .text-red { color: #f87171 !important; }
    .text-amber { color: #fbbf24 !important; }
    .text-emerald { color: #34d399 !important; }
    .text-indigo { color: #a5b4fc !important; }
    .text-slate { color: #94a3b8 !important; }
    .text-purple { color: #d8b4fe !important; }
    .text-rose { color: #fb7185 !important; }
    .text-orange { color: #fdba74 !important; }
    .text-cyan { color: #22d3ee !important; }

    /* Tabs Bar */
    .tabs-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem;
      border-radius: 12px;
    }
    .tabs-group {
      display: flex;
      gap: 0.5rem;
    }
    .tab-button {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--text-secondary);
      background: transparent;
      border: none;
      cursor: pointer;
      transition: all var(--transition-fast);
    }
    .tab-button:hover {
      color: var(--text-primary);
      background: rgba(255, 255, 255, 0.05);
    }
    .tab-button.active {
      color: #ffffff;
      background: var(--primary-gradient);
      box-shadow: 0 4px 12px var(--primary-glow);
    }
    .tab-badge {
      font-size: 0.7rem;
      padding: 0.1rem 0.4rem;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.25);
      color: #ffffff;
      font-weight: 700;
    }

    /* Filters Row */
    .filters-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      gap: 1rem;
    }
    .filter-chips {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .filter-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
    }
    .chip {
      padding: 0.35rem 0.75rem;
      border-radius: 20px;
      font-size: 0.78rem;
      font-weight: 600;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      cursor: pointer;
      transition: all var(--transition-fast);
    }
    .chip:hover, .chip.active {
      color: #ffffff;
      border-color: #6366f1;
      background: rgba(99, 102, 241, 0.2);
    }
    .chip-red.active { border-color: #ef4444; background: rgba(239, 68, 68, 0.2); }
    .chip-amber.active { border-color: #f59e0b; background: rgba(245, 158, 11, 0.2); }
    .chip-emerald.active { border-color: #10b981; background: rgba(16, 185, 129, 0.2); }
    .chip-purple.active { border-color: #a855f7; background: rgba(168, 85, 247, 0.2); }
    .chip-rose.active { border-color: #f43f5e; background: rgba(244, 63, 94, 0.2); }

    .advisory-notice {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
      color: var(--text-muted);
      background: rgba(255, 255, 255, 0.03);
      padding: 0.35rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--border-subtle);
    }

    /* Recommendations Cards */
    .recommendations-container {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .recommendation-card {
      padding: 1.25rem;
      border-radius: 14px;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: 1rem;
      transition: all var(--transition-fast);
    }
    .recommendation-card:hover {
      border-color: rgba(99, 102, 241, 0.4);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    }
    .highlight-critical {
      border-left: 4px solid #ef4444 !important;
      background: linear-gradient(90deg, rgba(239, 68, 68, 0.04) 0%, var(--bg-surface) 100%);
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
    }
    .product-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.35rem;
    }
    .product-name {
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }
    .product-sku {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .recommendation-pill {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      padding: 0.4rem 0.85rem;
      border-radius: 8px;
      border: 1px solid transparent;
    }
    .rec-label {
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .rec-action {
      font-size: 0.95rem;
      font-weight: 800;
    }

    .rec-pill-urgent {
      background: rgba(239, 68, 68, 0.15);
      border-color: rgba(239, 68, 68, 0.3);
      color: #f87171;
    }
    .rec-pill-consider {
      background: rgba(245, 158, 11, 0.15);
      border-color: rgba(245, 158, 11, 0.3);
      color: #fbbf24;
    }
    .rec-pill-hold {
      background: rgba(168, 85, 247, 0.15);
      border-color: rgba(168, 85, 247, 0.3);
      color: #c084fc;
    }
    .rec-pill-healthy {
      background: rgba(16, 185, 129, 0.15);
      border-color: rgba(16, 185, 129, 0.3);
      color: #34d399;
    }

    .data-quality-badge {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
    }
    .dq-high { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .dq-limited { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
    .dq-insufficient { background: rgba(148, 163, 184, 0.15); color: #94a3b8; }

    /* Metrics Strip */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 0.75rem;
      background: rgba(0, 0, 0, 0.2);
      padding: 0.85rem;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
    }
    .metric-box {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }
    .metric-label {
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .metric-val {
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--text-primary);
    }
    .metric-sub {
      font-size: 0.68rem;
      color: var(--text-secondary);
    }
    .highlight-box {
      background: rgba(6, 182, 212, 0.08);
      padding: 0.4rem 0.6rem;
      border-radius: 8px;
      border: 1px solid rgba(6, 182, 212, 0.2);
    }

    /* Reason Banner */
    .reason-banner {
      background: rgba(99, 102, 241, 0.08);
      border-left: 3px solid #6366f1;
      padding: 0.75rem 1rem;
      border-radius: 0 8px 8px 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .reason-header {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .reason-title {
      font-size: 0.75rem;
      font-weight: 700;
      color: #a5b4fc;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .reason-text {
      font-size: 0.84rem;
      color: var(--text-secondary);
      line-height: 1.45;
      margin: 0;
    }

    /* Card Actions */
    .card-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 0.5rem;
      border-top: 1px solid var(--border-subtle);
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .actions-left, .actions-right {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    /* Supplier Directory */
    .supplier-card {
      padding: 1.25rem;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .supplier-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .supplier-title {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }
    .supplier-stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
      background: rgba(0, 0, 0, 0.2);
      padding: 0.75rem;
      border-radius: 8px;
    }
    .s-stat {
      display: flex;
      flex-direction: column;
    }
    .s-label { font-size: 0.68rem; color: var(--text-muted); text-transform: uppercase; }
    .s-val { font-size: 1rem; font-weight: 700; }
    .supplier-spend-bar {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: var(--text-secondary);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 0.4rem;
    }
    .supplier-narrative {
      font-size: 0.8rem;
      color: var(--text-secondary);
      line-height: 1.4;
      margin: 0;
    }
    .quality-issues-box {
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.2);
      border-radius: 6px;
      padding: 0.5rem 0.75rem;
    }
    .quality-title { font-size: 0.7rem; font-weight: 700; color: #f87171; }
    .quality-list { font-size: 0.72rem; color: #fca5a5; margin-top: 0.25rem; list-style: none; padding: 0; }

    /* Quotation Analyzer */
    .quotation-analyzer-layout {
      display: grid;
      grid-template-columns: 380px 1fr;
      gap: 1.25rem;
    }
    @media (max-width: 992px) {
      .quotation-analyzer-layout { grid-template-columns: 1fr; }
    }
    .analyzer-form {
      padding: 1.25rem;
      border-radius: 14px;
    }
    .form-header {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .result-card {
      padding: 1.25rem;
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .result-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 0.85rem;
    }
    .flags-bar {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .flag-pill {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.2rem 0.6rem;
      border-radius: 4px;
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.3);
    }
    .benchmark-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.75rem;
      background: rgba(0, 0, 0, 0.2);
      padding: 0.85rem;
      border-radius: 10px;
    }
    .b-box { display: flex; flex-direction: column; }
    .b-label { font-size: 0.68rem; color: var(--text-muted); text-transform: uppercase; }
    .b-val { font-size: 1.1rem; font-weight: 700; }
    .ai-assessment-box {
      background: rgba(99, 102, 241, 0.1);
      border: 1px solid rgba(99, 102, 241, 0.25);
      border-radius: 10px;
      padding: 1rem;
    }
    .ai-box-title { font-size: 0.8rem; font-weight: 700; color: #a5b4fc; margin-bottom: 0.4rem; display: flex; align-items: center; gap: 0.35rem; }
    .ai-box-text { font-size: 0.875rem; color: #ffffff; line-height: 1.5; margin-bottom: 0.5rem; }
    .ai-box-sub { font-size: 0.78rem; color: var(--text-secondary); line-height: 1.4; margin: 0; }
    .alt-suppliers-section {
      margin-top: 0.5rem;
    }
    .alt-title { font-size: 0.8rem; font-weight: 700; color: var(--text-primary); margin-bottom: 0.5rem; }

    /* Conversational Chat Drawer (Section 9) */
    .chat-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      justify-content: flex-end;
    }
    .chat-drawer {
      width: 460px;
      max-width: 100%;
      height: 100vh;
      background: #0f172a;
      border-left: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      box-shadow: -8px 0 32px rgba(0, 0, 0, 0.6);
    }
    .chat-header {
      padding: 1.25rem;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(30, 41, 59, 0.8);
    }
    .ai-avatar {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
    }
    .chat-title { font-size: 1.1rem; font-weight: 700; color: #ffffff; margin: 0; }
    .chat-status { font-size: 0.7rem; color: #10b981; }

    .chat-messages {
      flex: 1;
      padding: 1.25rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .chat-bubble-container {
      display: flex;
      gap: 0.6rem;
      max-width: 88%;
    }
    .chat-bubble-container.user-msg {
      align-self: flex-end;
      flex-direction: row-reverse;
    }
    .chat-bubble-container.ai-msg {
      align-self: flex-start;
    }
    .msg-avatar {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }
    .chat-bubble {
      padding: 0.75rem 1rem;
      border-radius: 12px;
      font-size: 0.84rem;
      line-height: 1.5;
    }
    .user-msg .chat-bubble {
      background: var(--primary-gradient);
      color: #ffffff;
      border-bottom-right-radius: 2px;
    }
    .ai-msg .chat-bubble {
      background: #1e293b;
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-bottom-left-radius: 2px;
    }
    .msg-time {
      display: block;
      font-size: 0.65rem;
      color: var(--text-muted);
      margin-top: 0.35rem;
      text-align: right;
    }
    .followup-chips {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      margin-top: 0.75rem;
    }
    .chip-button {
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.3);
      color: #c7d2fe;
      padding: 0.3rem 0.65rem;
      border-radius: 6px;
      font-size: 0.75rem;
      text-align: left;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .chip-button:hover {
      background: rgba(99, 102, 241, 0.3);
      color: #ffffff;
    }
    .chat-product-cards {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }
    .chat-prod-card {
      background: rgba(0, 0, 0, 0.25);
      padding: 0.65rem;
      border-radius: 8px;
      border: 1px solid var(--border-subtle);
    }

    .chat-starters {
      padding: 0.75rem 1.25rem;
      background: rgba(15, 23, 42, 0.95);
      border-top: 1px solid var(--border-subtle);
    }
    .starter-chips {
      display: flex;
      gap: 0.4rem;
      overflow-x: auto;
      padding-bottom: 0.25rem;
    }
    .chip-button-sm {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      padding: 0.25rem 0.5rem;
      border-radius: 14px;
      font-size: 0.7rem;
      white-space: nowrap;
      cursor: pointer;
    }
    .chip-button-sm:hover {
      color: #ffffff;
      background: rgba(99, 102, 241, 0.2);
      border-color: #6366f1;
    }

    .chat-input-form {
      padding: 1rem 1.25rem;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      gap: 0.5rem;
      background: #0f172a;
    }

    /* Explainable AI Modal */
    .explain-box {
      background: rgba(0, 0, 0, 0.3);
      padding: 1rem;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
    }
    .explain-box-title { font-size: 0.78rem; font-weight: 700; color: #a5b4fc; text-transform: uppercase; margin-bottom: 0.4rem; }
    .formula-code { font-size: 0.85rem; color: #38bdf8; }
    .explain-subbox {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 0.85rem;
    }
    .subbox-title { font-size: 0.75rem; font-weight: 700; color: var(--text-primary); margin-bottom: 0.25rem; }

    .kpi-mini {
      padding: 0.65rem;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
    }
    .kpi-mini-label { font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; }
    .kpi-mini-val { font-size: 1rem; font-weight: 700; }

    .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .text-xs { font-size: 0.75rem; }
    .font-mono { font-family: monospace; }
  `]
})
export class SmartPurchaseAssistantComponent implements OnInit {
  private aiService = inject(AiAssistantService);
  private purchasesService = inject(PurchasesService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  dashboard = signal<SmartPurchaseDashboard | null>(null);
  reorders = signal<SmartReorderRecommendation[]>([]);
  demandTrends = signal<DemandTrend[]>([]);
  suppliersList = signal<SupplierPerformance[]>([]);
  suppliers = signal<Supplier[]>([]);

  isLoading = signal<boolean>(false);
  activeTab: 'reorders' | 'demand' | 'suppliers' | 'quotation' = 'reorders';
  statusFilter: string = 'All';
  filterCostIncrease: boolean = false;
  searchQuery: string = '';

  // Explain Modal
  selectedExplainRec: SmartReorderRecommendation | null = null;

  // Multi-warehouse Stock Modal
  selectedWarehouseRec: SmartReorderRecommendation | null = null;

  // Quotation Analyzer Form & State
  quoteRequest: QuotationAnalysisRequest = {
    productName: '',
    supplierName: '',
    quotedQuantity: 100,
    quotedUnitPrice: 0,
    discountPercentage: 0,
    taxPercentage: 18,
    deliveryLocation: 'Main Warehouse',
    quotedLeadTimeDays: 7,
    paymentTerms: 'Net 30 Days',
    validityDays: 15
  };
  quotationResult: QuotationAnalysisResult | null = null;
  isAnalyzingQuote = signal<boolean>(false);

  // Conversational AI Chat State
  showChatDrawer: boolean = false;
  chatInput: string = '';
  isChatLoading: boolean = false;
  chatMessages: ChatMessage[] = [];

  // Create Purchase Order Modal (Pre-filled from AI Reorder)
  showCreatePOModal: boolean = false;
  activePOProduct: SmartReorderRecommendation | null = null;
  poSupplierId: string = '';
  poWarehouseId: string = '';
  poOrderDate: string = new Date().toISOString().split('T')[0];
  poDeliveryDate: string = '';
  poQuantity: number = 0;
  poUnitPrice: number = 0;
  poNotes: string = '';
  isSubmittingPO: boolean = false;

  warehouses: Array<{ id: string; name: string; code: string }> = [
    { id: '11111111-1111-1111-1111-111111111111', name: 'Central Distribution Center', code: 'WH-CENTRAL' }
  ];

  ngOnInit(): void {
    this.loadDashboard();
    this.loadSuppliers();
    this.initializeChat();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.aiService.getDashboard().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) {
          this.dashboard.set(res.data);
          this.reorders.set(res.data.reorderRecommendations);
          this.demandTrends.set(res.data.demandTrends);
          this.suppliersList.set(res.data.supplierPerformances);

          // Populate warehouses from stock breakdown if available
          const firstWithWh = res.data.reorderRecommendations.find(r => r.warehouseStocks?.length > 0);
          if (firstWithWh && firstWithWh.warehouseStocks.length > 0) {
            this.warehouses = firstWithWh.warehouseStocks.map(w => ({
              id: w.warehouseId,
              name: w.warehouseName,
              code: 'WH-STORE'
            }));
            this.poWarehouseId = this.warehouses[0].id;
          }
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.notification.error('Failed to load AI Smart Purchase insights: ' + (err.error?.message || err.message));
      }
    });
  }

  loadSuppliers(): void {
    this.purchasesService.getSuppliers('', true, 1, 100).subscribe({
      next: (res) => {
        if (res.data?.items) {
          this.suppliers.set(res.data.items);
        }
      }
    });
  }

  initializeChat(): void {
    this.chatMessages = [
      {
        sender: 'ai',
        text: "👋 Welcome to your **AI Smart Purchase Assistant**.\n\nI have analyzed your real-time stock balances, sales consumption trends, and supplier lead times. How can I assist with your purchasing decisions today?",
        timestamp: new Date(),
        suggestedFollowups: [
          'Which products are running low?',
          'What should I purchase this week?',
          'Which products have increasing demand?'
        ]
      }
    ];
  }

  setActiveTab(tab: 'reorders' | 'demand' | 'suppliers' | 'quotation'): void {
    this.activeTab = tab;
  }

  filterByStatus(status: string): void {
    this.statusFilter = status;
    this.filterCostIncrease = false;
    this.activeTab = 'reorders';
  }

  filterByCostIncrease(): void {
    this.filterCostIncrease = !this.filterCostIncrease;
    this.statusFilter = 'All';
    this.activeTab = 'reorders';
  }

  get filteredReorders(): SmartReorderRecommendation[] {
    let list = this.reorders();

    if (this.filterCostIncrease) {
      list = list.filter(r => r.priceChangePercentage > 3 || (r.lastPurchasePrice > r.averageHistoricalPrice && r.averageHistoricalPrice > 0));
    } else if (this.statusFilter !== 'All') {
      list = list.filter(r => r.stockHealthStatus === this.statusFilter);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(r =>
        r.productName.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.preferredSupplierName.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q)
      );
    }

    return list;
  }

  get filteredDemandTrends(): DemandTrend[] {
    let list = this.demandTrends();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(t => t.productName.toLowerCase().includes(q) || t.sku.toLowerCase().includes(q));
    }
    return list;
  }

  get filteredSuppliers(): SupplierPerformance[] {
    let list = this.suppliersList();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(s => s.supplierName.toLowerCase().includes(q) || s.supplierCode.toLowerCase().includes(q));
    }
    return list;
  }

  // Explain modal
  openExplainModal(rec: SmartReorderRecommendation): void {
    this.selectedExplainRec = rec;
  }

  closeExplainModal(): void {
    this.selectedExplainRec = null;
  }

  // Multi-warehouse Stock modal
  openWarehouseStocks(rec: SmartReorderRecommendation): void {
    this.selectedWarehouseRec = rec;
  }

  ignoreRecommendation(rec: SmartReorderRecommendation): void {
    this.reorders.update(list => list.filter(r => r.productId !== rec.productId));
    this.notification.info(`Dismissed recommendation for ${rec.productName}.`);
  }

  // Quotation Analyzer
  openQuotationAnalyzerForProduct(rec: SmartReorderRecommendation): void {
    this.activeTab = 'quotation';
    this.quoteRequest.productId = rec.productId;
    this.quoteRequest.productName = rec.productName;
    this.quoteRequest.quotedUnitPrice = rec.currentSupplierPrice > 0 ? rec.currentSupplierPrice : rec.lastPurchasePrice;
    this.quoteRequest.supplierName = rec.preferredSupplierName !== 'Not Assigned' ? rec.preferredSupplierName : '';
    this.quoteRequest.quotedQuantity = rec.recommendedPurchaseQuantity > 0 ? rec.recommendedPurchaseQuantity : 100;
    this.quoteRequest.quotedLeadTimeDays = rec.supplierLeadTimeDays;
  }

  onQuotationProductSelect(): void {
    if (this.quoteRequest.productId) {
      const rec = this.reorders().find(r => r.productId === this.quoteRequest.productId);
      if (rec) {
        this.quoteRequest.productName = rec.productName;
        this.quoteRequest.quotedUnitPrice = rec.currentSupplierPrice > 0 ? rec.currentSupplierPrice : rec.lastPurchasePrice;
        this.quoteRequest.quotedQuantity = rec.recommendedPurchaseQuantity > 0 ? rec.recommendedPurchaseQuantity : 100;
        this.quoteRequest.quotedLeadTimeDays = rec.supplierLeadTimeDays;
        if (rec.preferredSupplierName !== 'Not Assigned') {
          this.quoteRequest.supplierName = rec.preferredSupplierName;
        }
      }
    }
  }

  analyzeQuotation(): void {
    if (!this.quoteRequest.productId && !this.quoteRequest.productName) {
      this.notification.warning('Please specify a product for quotation analysis.');
      return;
    }

    this.isAnalyzingQuote.set(true);
    this.aiService.analyzeQuotation(this.quoteRequest).subscribe({
      next: (res) => {
        this.isAnalyzingQuote.set(false);
        if (res.data) {
          this.quotationResult = res.data;
          this.notification.success('Quotation analysis completed successfully.');
        }
      },
      error: (err) => {
        this.isAnalyzingQuote.set(false);
        this.notification.error('Quotation analysis failed: ' + (err.error?.message || err.message));
      }
    });
  }

  // Conversational AI Drawer
  openChatDrawer(): void {
    this.showChatDrawer = true;
  }

  closeChatDrawer(): void {
    this.showChatDrawer = false;
  }

  sendQuery(question: string): void {
    this.chatInput = question;
    this.submitChatInput();
  }

  submitChatInput(): void {
    const q = this.chatInput.trim();
    if (!q || this.isChatLoading) return;

    this.chatMessages.push({
      sender: 'user',
      text: q,
      timestamp: new Date()
    });
    this.chatInput = '';
    this.isChatLoading = true;

    this.aiService.askChat({ question: q }).subscribe({
      next: (res) => {
        this.isChatLoading = false;
        if (res.data) {
          this.chatMessages.push({
            sender: 'ai',
            text: res.data.answer,
            timestamp: new Date(),
            suggestedFollowups: res.data.suggestedFollowups,
            referencedProducts: res.data.referencedProducts
          });
        }
      },
      error: (err) => {
        this.isChatLoading = false;
        this.chatMessages.push({
          sender: 'ai',
          text: '❌ Could not retrieve AI analysis: ' + (err.error?.message || err.message),
          timestamp: new Date()
        });
      }
    });
  }

  // Pre-filled PO Creation
  openCreatePOModal(rec: SmartReorderRecommendation): void {
    this.activePOProduct = rec;
    this.poQuantity = rec.recommendedPurchaseQuantity > 0 ? rec.recommendedPurchaseQuantity : 10;
    this.poUnitPrice = rec.currentSupplierPrice > 0 ? rec.currentSupplierPrice : rec.lastPurchasePrice;
    this.poNotes = `AI Reorder Assistant Requisition: ${rec.aiRecommendation}`;

    // Delivery date = today + lead time
    const d = new Date();
    d.setDate(d.getDate() + rec.supplierLeadTimeDays);
    this.poDeliveryDate = d.toISOString().split('T')[0];

    // Preselect supplier
    if (rec.preferredSupplierId) {
      this.poSupplierId = rec.preferredSupplierId;
    } else if (this.suppliers().length > 0) {
      this.poSupplierId = this.suppliers()[0].id;
    }

    if (rec.warehouseStocks?.length > 0) {
      this.poWarehouseId = rec.warehouseStocks[0].warehouseId;
    } else if (this.warehouses.length > 0) {
      this.poWarehouseId = this.warehouses[0].id;
    }

    this.showCreatePOModal = true;
  }

  closeCreatePOModal(): void {
    this.showCreatePOModal = false;
    this.activePOProduct = null;
  }

  submitPO(): void {
    if (!this.activePOProduct || !this.poSupplierId || !this.poWarehouseId) {
      this.notification.warning('Please select a supplier and destination warehouse.');
      return;
    }

    this.isSubmittingPO = true;
    const req: CreatePurchaseOrderRequest = {
      supplierId: this.poSupplierId,
      warehouseId: this.poWarehouseId,
      orderDate: this.poOrderDate,
      expectedDeliveryDate: this.poDeliveryDate || undefined,
      notes: this.poNotes,
      items: [
        {
          productId: this.activePOProduct.productId,
          orderedQuantity: this.poQuantity,
          unitPrice: this.poUnitPrice,
          taxRate: 18,
          notes: 'AI Automated Reorder Line'
        }
      ]
    };

    this.purchasesService.createOrder(req).subscribe({
      next: (res) => {
        this.isSubmittingPO = false;
        this.closeCreatePOModal();
        this.notification.success(`Purchase Order ${res.data?.poNumber || ''} created successfully!`);
        this.loadDashboard();
      },
      error: (err) => {
        this.isSubmittingPO = false;
        this.notification.error('Failed to create purchase order: ' + (err.error?.message || err.message));
      }
    });
  }

  // Helpers
  getHealthBadgeClass(status: string): string {
    switch (status) {
      case 'Critical': return 'badge-rose';
      case 'Low': return 'badge-amber';
      case 'Healthy': return 'badge-emerald';
      case 'Overstocked': return 'badge-purple';
      default: return 'badge-subtle';
    }
  }

  getRecommendationPillClass(rec: string): string {
    if (rec.includes('Urgently') || rec.includes('Critical')) return 'rec-pill-urgent';
    if (rec.includes('Consider') || rec.includes('Reorder')) return 'rec-pill-consider';
    if (rec.includes('Hold')) return 'rec-pill-hold';
    return 'rec-pill-healthy';
  }

  getDataQualityClass(dq: string): string {
    switch (dq) {
      case 'High': return 'dq-high';
      case 'Limited': return 'dq-limited';
      default: return 'dq-insufficient';
    }
  }

  getGrowthColorClass(growth: number): string {
    if (growth > 10) return 'text-emerald';
    if (growth < -10) return 'text-red';
    return 'text-slate';
  }

  getTrendBadgeClass(trend: string): string {
    switch (trend) {
      case 'Spike': return 'badge-indigo';
      case 'Increasing': return 'badge-emerald';
      case 'Decreasing': return 'badge-amber';
      case 'Drop': return 'badge-rose';
      default: return 'badge-subtle';
    }
  }

  getQuoteAssessmentBadgeClass(assessment: string): string {
    if (assessment.includes('Higher') || assessment.includes('Spike')) return 'badge-rose';
    if (assessment.includes('Discount') || assessment.includes('Advantage') || assessment.includes('Below')) return 'badge-emerald';
    return 'badge-indigo';
  }

  formatMarkdown(text: string): string {
    if (!text) return '';
    return text
      .replace(/### (.*?)\n/g, '<h4 style="font-weight:700; color:#ffffff; margin: 0.5rem 0 0.25rem;">$1</h4>')
      .replace(/#### (.*?)\n/g, '<h5 style="font-weight:600; color:#a5b4fc; margin: 0.4rem 0 0.2rem;">$1</h5>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>')
      .replace(/> \*(.*?)\*/g, '<blockquote style="border-left: 2px solid #6366f1; padding-left: 8px; color: #cbd5e1; margin: 4px 0;">$1</blockquote>');
  }

  formatPct(val: number): string {
    if (!val && val !== 0) return '0%';
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(1)}%`;
  }
}
