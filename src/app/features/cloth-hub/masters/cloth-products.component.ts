import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ClothHubService, ClothProductDetail, ClothBrand, ClothCategory, ClothSize, ClothColour, ClothFabric } from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-products-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; MASTERS</span>
          </div>
          <h1 class="page-title mt-1">Garment Articles & Variant Matrix</h1>
          <p class="page-subtitle">Manage garment SKUs, brands, categories, and size-colour inventory matrices.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/masters/all" class="btn btn-secondary">
            <span>⚙️ Masters Hub</span>
          </a>
          <button (click)="openCreateModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Register Garment & Matrix</span>
          </button>
        </div>
      </div>

      <!-- KPI Overview Strip -->
      <div class="kpi-strip">
        <div class="glass-panel kpi-card">
          <span class="kpi-label">Total Articles</span>
          <span class="kpi-val text-white">{{ products().length }}</span>
        </div>
        <div class="glass-panel kpi-card">
          <span class="kpi-label">Active Size-Colour SKUs</span>
          <span class="kpi-val text-fuchsia">{{ totalVariantSkus() }}</span>
        </div>
        <div class="glass-panel kpi-card">
          <span class="kpi-label">Total Garments on Hand</span>
          <span class="kpi-val text-emerald">{{ totalGarmentPieces() }} Pcs</span>
        </div>
        <div class="glass-panel kpi-card">
          <span class="kpi-label">Catalog Valuation</span>
          <span class="kpi-val text-indigo">₹{{ totalValuation().toLocaleString('en-IN') }}</span>
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="glass-panel filter-panel">
        <div class="search-input-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4 search-icon">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text" 
            [(ngModel)]="searchQuery" 
            (ngModelChange)="onFilterChange()" 
            placeholder="Search garment name, SKU prefix, or design number..." 
            class="filter-search" />
        </div>

        <div class="select-filters">
          <select [(ngModel)]="selectedBrandFilter" (ngModelChange)="onFilterChange()" class="filter-select">
            <option value="">All Brands</option>
            @for (b of brands(); track b.id) {
              <option [value]="b.id">{{ b.name }}</option>
            }
          </select>

          <select [(ngModel)]="selectedCategoryFilter" (ngModelChange)="onFilterChange()" class="filter-select">
            <option value="">All Categories</option>
            @for (c of categories(); track c.id) {
              <option [value]="c.id">{{ c.name }} ({{ c.gender }})</option>
            }
          </select>
        </div>
      </div>

      <!-- Garment Products List Table -->
      <div class="glass-panel table-panel">
        <div class="table-responsive">
          <table class="cloth-table">
            <thead>
              <tr>
                <th style="width: 40px;"></th>
                <th>Article / Product</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Gender</th>
                <th class="text-right">Base MRP</th>
                <th class="text-right">Selling Price</th>
                <th class="text-center">Variants</th>
                <th class="text-right">Stock</th>
                <th class="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                <tr>
                  <td colspan="10" class="text-center py-8 text-muted">
                    Loading Garment Catalog...
                  </td>
                </tr>
              } @else if (products().length === 0) {
                <tr>
                  <td colspan="10" class="text-center py-8 text-muted">
                    No garment products found. Click <strong>Register Garment & Matrix</strong> to add your first apparel item.
                  </td>
                </tr>
              } @else {
                @for (p of products(); track p.id) {
                  <tr class="product-row" [class.row-expanded]="isExpanded(p.id)">
                    <td class="text-center">
                      <button (click)="toggleExpand(p.id)" class="expand-btn" title="Toggle Size-Colour Matrix">
                        {{ isExpanded(p.id) ? '▼' : '▶' }}
                      </button>
                    </td>
                    <td>
                      <div class="product-title-block">
                        <strong class="text-white">{{ p.name }}</strong>
                        <span class="sku-tag font-mono">{{ p.skuPrefix }} &bull; Design: {{ p.designNumber || 'N/A' }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="brand-tag">{{ p.brandName }}</span>
                    </td>
                    <td>
                      <span class="category-tag">{{ p.categoryName }}</span>
                    </td>
                    <td>
                      <span class="gender-pill">{{ p.gender }}</span>
                    </td>
                    <td class="text-right font-mono text-muted">
                      ₹{{ p.baseMrp }}
                    </td>
                    <td class="text-right font-mono font-bold text-white">
                      ₹{{ p.baseSellingPrice }}
                    </td>
                    <td class="text-center">
                      <span class="badge-variants">{{ p.variants.length }} SKUs</span>
                    </td>
                    <td class="text-right font-mono font-bold" [class.text-emerald]="p.totalStock >= 10" [class.text-rose]="p.totalStock < 5">
                      {{ p.totalStock }} Pcs
                    </td>
                    <td class="text-center">
                      <button (click)="toggleExpand(p.id)" class="btn-sm-action">
                        {{ isExpanded(p.id) ? 'Hide Matrix' : 'View Matrix' }}
                      </button>
                    </td>
                  </tr>

                  <!-- EXPANDED SIZE-COLOUR VARIANT MATRIX ROW -->
                  @if (isExpanded(p.id)) {
                    <tr class="variant-matrix-row animate-fade-in">
                      <td colspan="10" class="p-0">
                        <div class="matrix-wrapper">
                          <div class="matrix-header">
                            <span class="matrix-title">📐 Size &times; Colour Stock Matrix for {{ p.name }}</span>
                            <span class="matrix-hint">Each variant possesses an independent SKU, Barcode, and stock balance</span>
                          </div>

                          <div class="variants-table-wrap">
                            <table class="variants-inner-table">
                              <thead>
                                <tr>
                                  <th>Size</th>
                                  <th>Colour</th>
                                  <th>Variant SKU</th>
                                  <th>Barcode (EAN-13)</th>
                                  <th class="text-right">MRP</th>
                                  <th class="text-right">Cost Rate</th>
                                  <th class="text-right">Selling Price</th>
                                  <th class="text-right">Current Stock</th>
                                  <th class="text-center">Stock Quick Adjust</th>
                                </tr>
                              </thead>
                              <tbody>
                                @for (v of p.variants; track v.id) {
                                  <tr>
                                    <td>
                                      <span class="size-pill font-mono">{{ v.sizeName }}</span>
                                    </td>
                                    <td>
                                      <div class="colour-pill">
                                        <span class="swatch-dot" [style.background-color]="v.colourHex"></span>
                                        <span>{{ v.colourName }}</span>
                                      </div>
                                    </td>
                                    <td>
                                      <span class="font-mono text-xs text-indigo font-bold">{{ v.sku }}</span>
                                    </td>
                                    <td>
                                      <span class="font-mono text-xs text-muted">{{ v.barcode }}</span>
                                    </td>
                                    <td class="text-right font-mono">₹{{ v.mrp }}</td>
                                    <td class="text-right font-mono text-secondary">₹{{ v.purchasePrice }}</td>
                                    <td class="text-right font-mono font-bold text-white">₹{{ v.sellingPrice }}</td>
                                    <td class="text-right font-mono font-bold" [class.text-emerald]="v.currentStock >= 5" [class.text-rose]="v.currentStock < 3">
                                      {{ v.currentStock }} Pcs
                                    </td>
                                    <td class="text-center">
                                      <div class="stock-adjust-actions">
                                        <button (click)="adjustStock(v, -1)" class="adjust-btn" title="Decrease 1 piece">-</button>
                                        <span class="font-mono text-xs">{{ v.currentStock }}</span>
                                        <button (click)="adjustStock(v, 1)" class="adjust-btn" title="Increase 1 piece">+</button>
                                      </div>
                                    </td>
                                  </tr>
                                }
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </td>
                    </tr>
                  }
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL: REGISTER GARMENT & GENERATE SIZE X COLOUR MATRIX -->
      @if (showModal()) {
        <div class="modal-backdrop animate-fade-in" (click)="closeModal()">
          <div class="modal-card glass-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div>
                <h2 class="modal-title">Register Garment & Generate Size &times; Colour Matrix</h2>
                <p class="modal-subtitle">Automatically creates unique SKUs, Barcodes, and Stock Ledgers for every variant</p>
              </div>
              <button (click)="closeModal()" class="close-btn">&times;</button>
            </div>

            <form (ngSubmit)="submitProduct()" class="modal-body">
              <!-- Row 1: Basic Garment Info -->
              <div class="form-grid-3">
                <div class="form-group">
                  <label class="form-label">Garment Article Name <span class="required">*</span></label>
                  <input type="text" [(ngModel)]="newProduct.name" name="name" placeholder="e.g. Slim Fit Denim Jeans" required class="form-control" />
                </div>

                <div class="form-group">
                  <label class="form-label">SKU Prefix <span class="required">*</span></label>
                  <input type="text" [(ngModel)]="newProduct.skuPrefix" name="skuPrefix" placeholder="e.g. LEV-SLIM" required class="form-control text-uppercase" />
                </div>

                <div class="form-group">
                  <label class="form-label">Brand <span class="required">*</span></label>
                  <select [(ngModel)]="newProduct.brandId" name="brandId" required class="form-control">
                    <option value="">-- Select Brand --</option>
                    @for (b of brands(); track b.id) {
                      <option [value]="b.id">{{ b.name }} ({{ b.code }})</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Row 2: Category, Gender, Fabric -->
              <div class="form-grid-3">
                <div class="form-group">
                  <label class="form-label">Category <span class="required">*</span></label>
                  <select [(ngModel)]="newProduct.categoryId" name="categoryId" required class="form-control">
                    <option value="">-- Select Category --</option>
                    @for (c of categories(); track c.id) {
                      <option [value]="c.id">{{ c.name }} ({{ c.gender }})</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Gender Segment</label>
                  <select [(ngModel)]="newProduct.gender" name="gender" class="form-control">
                    <option value="Men's">Men's</option>
                    <option value="Women's">Women's</option>
                    <option value="Kids">Kids</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Fabric / Material</label>
                  <select [(ngModel)]="newProduct.fabricId" name="fabricId" class="form-control">
                    <option value="">-- Select Fabric --</option>
                    @for (f of fabrics(); track f.id) {
                      <option [value]="f.id">{{ f.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Row 3: Pricing & Tax -->
              <div class="form-grid-4">
                <div class="form-group">
                  <label class="form-label">Base MRP (₹) <span class="required">*</span></label>
                  <input type="number" [(ngModel)]="newProduct.baseMrp" name="baseMrp" required class="form-control" />
                </div>

                <div class="form-group">
                  <label class="form-label">Purchase Cost (₹) <span class="required">*</span></label>
                  <input type="number" [(ngModel)]="newProduct.basePurchasePrice" name="basePurchasePrice" required class="form-control" />
                </div>

                <div class="form-group">
                  <label class="form-label">Retail Selling Price (₹) <span class="required">*</span></label>
                  <input type="number" [(ngModel)]="newProduct.baseSellingPrice" name="baseSellingPrice" required class="form-control" />
                </div>

                <div class="form-group">
                  <label class="form-label">GST Tax Rate (%)</label>
                  <select [(ngModel)]="newProduct.gstRate" name="gstRate" class="form-control">
                    <option [value]="5">5% (Below ₹1000)</option>
                    <option [value]="12">12% (Above ₹1000)</option>
                    <option [value]="18">18%</option>
                  </select>
                </div>
              </div>

              <!-- Section: Interactive Matrix Multiplier -->
              <div class="matrix-selector-box">
                <div class="box-title">
                  <span>📐 Select Sizes &amp; Colours to Generate Variants</span>
                  <span class="preview-counter badge-fuchsia">
                    {{ newProduct.selectedSizeIds.length * newProduct.selectedColourIds.length }} Variants Will Be Generated
                  </span>
                </div>

                <!-- Sizes Chips -->
                <div class="selector-row">
                  <span class="selector-label">Sizes:</span>
                  <div class="chips-group">
                    @for (s of sizes(); track s.id) {
                      <button 
                        type="button" 
                        (click)="toggleSize(s.id)" 
                        class="chip-btn font-mono" 
                        [class.active]="isSizeSelected(s.id)">
                        {{ s.name }}
                      </button>
                    }
                  </div>
                </div>

                <!-- Colours Chips -->
                <div class="selector-row">
                  <span class="selector-label">Colours:</span>
                  <div class="chips-group">
                    @for (col of colours(); track col.id) {
                      <button 
                        type="button" 
                        (click)="toggleColour(col.id)" 
                        class="chip-btn chip-colour" 
                        [class.active]="isColourSelected(col.id)">
                        <span class="swatch-dot" [style.background-color]="col.hexCode"></span>
                        <span>{{ col.name }}</span>
                      </button>
                    }
                  </div>
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" (click)="closeModal()" class="btn btn-secondary">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="submitting() || newProduct.selectedSizeIds.length === 0 || newProduct.selectedColourIds.length === 0">
                  {{ submitting() ? 'Generating Variants...' : 'Generate Matrix & Save Product' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .cloth-products-page {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .page-header {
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
    }
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1.25rem;
    }
    @media (max-width: 1024px) {
      .kpi-strip { grid-template-columns: repeat(2, 1fr); }
    }
    .kpi-card {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .kpi-label {
      font-size: 0.75rem;
      color: var(--text-secondary);
      font-weight: 600;
    }
    .kpi-val {
      font-size: 1.5rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }
    .filter-panel {
      padding: 1rem 1.25rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .search-input-wrap {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 0.5rem 0.85rem;
      flex: 1;
      min-width: 320px;
    }
    .search-icon {
      color: var(--text-muted);
    }
    .filter-search {
      background: transparent;
      border: none;
      outline: none;
      color: #fff;
      font-size: 0.85rem;
      width: 100%;
    }
    .select-filters {
      display: flex;
      gap: 0.75rem;
    }
    .filter-select {
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      color: #fff;
      padding: 0.5rem 0.85rem;
      font-size: 0.825rem;
      outline: none;
    }
    .table-panel {
      padding: 0;
      overflow: hidden;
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
      padding: 0.75rem 1rem;
      color: var(--text-muted);
      font-size: 0.725rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-bottom: 1px solid var(--border-subtle);
      background: rgba(255, 255, 255, 0.02);
    }
    .cloth-table td {
      padding: 0.85rem 1rem;
      border-bottom: 1px solid var(--border-subtle);
      vertical-align: middle;
    }
    .product-row:hover {
      background: rgba(255, 255, 255, 0.02);
    }
    .product-row.row-expanded {
      background: rgba(236, 72, 153, 0.06);
    }
    .expand-btn {
      background: transparent;
      border: none;
      color: #f472b6;
      cursor: pointer;
      font-size: 0.8rem;
      padding: 0.25rem;
    }
    .product-title-block {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }
    .sku-tag {
      font-size: 0.7rem;
      color: var(--text-muted);
    }
    .brand-tag {
      font-weight: 600;
      color: #f472b6;
    }
    .category-tag {
      font-size: 0.775rem;
      color: var(--text-secondary);
    }
    .gender-pill {
      font-size: 0.7rem;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-secondary);
    }
    .badge-variants {
      font-size: 0.7rem;
      font-weight: 700;
      padding: 0.2rem 0.5rem;
      border-radius: 9999px;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.35);
      color: #a5b4fc;
    }
    .btn-sm-action {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
      padding: 0.3rem 0.65rem;
      border-radius: 6px;
      font-size: 0.725rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-sm-action:hover {
      background: rgba(236, 72, 153, 0.2);
      border-color: rgba(236, 72, 153, 0.5);
      color: #f472b6;
    }
    .matrix-wrapper {
      padding: 1.25rem 1.5rem;
      background: rgba(0, 0, 0, 0.35);
      border-bottom: 2px solid rgba(236, 72, 153, 0.4);
    }
    .matrix-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.85rem;
    }
    .matrix-title {
      font-size: 0.875rem;
      font-weight: 700;
      color: #ffffff;
    }
    .matrix-hint {
      font-size: 0.725rem;
      color: var(--text-muted);
    }
    .variants-inner-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.775rem;
      background: rgba(17, 24, 39, 0.6);
      border-radius: 8px;
      overflow: hidden;
    }
    .variants-inner-table th {
      padding: 0.55rem 0.75rem;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border-subtle);
      font-size: 0.7rem;
    }
    .variants-inner-table td {
      padding: 0.6rem 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }
    .size-pill {
      font-weight: 700;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
      background: rgba(99, 102, 241, 0.2);
      color: #a5b4fc;
    }
    .colour-pill {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .swatch-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.3);
    }
    .stock-adjust-actions {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }
    .adjust-btn {
      width: 22px;
      height: 22px;
      border-radius: 4px;
      border: 1px solid var(--border-subtle);
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
    }
    .adjust-btn:hover {
      background: #ec4899;
      border-color: #ec4899;
    }
    /* Modal Styles */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(8px);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .modal-card {
      width: 100%;
      max-width: 840px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 2rem;
      border-radius: 16px;
      border: 1px solid rgba(236, 72, 153, 0.3);
      background: #111827;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.5rem;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 1rem;
    }
    .modal-title {
      font-size: 1.25rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
    }
    .modal-subtitle {
      font-size: 0.775rem;
      color: var(--text-muted);
      margin: 0.2rem 0 0;
    }
    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 1.5rem;
      cursor: pointer;
      line-height: 1;
    }
    .form-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .form-grid-4 {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .form-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-secondary);
    }
    .form-control {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      color: #fff;
      font-size: 0.825rem;
      outline: none;
    }
    .form-control:focus {
      border-color: #ec4899;
    }
    .text-uppercase { text-transform: uppercase; }
    .matrix-selector-box {
      background: rgba(236, 72, 153, 0.05);
      border: 1px solid rgba(236, 72, 153, 0.25);
      border-radius: 12px;
      padding: 1.25rem;
      margin: 1.25rem 0;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .box-title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 700;
      font-size: 0.85rem;
      color: #ffffff;
    }
    .preview-counter {
      font-size: 0.725rem;
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
    }
    .selector-row {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .selector-label {
      width: 70px;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-muted);
    }
    .chips-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .chip-btn {
      padding: 0.35rem 0.75rem;
      border-radius: 6px;
      border: 1px solid var(--border-subtle);
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-secondary);
      font-size: 0.775rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      transition: all 0.15s ease;
    }
    .chip-btn:hover {
      border-color: rgba(236, 72, 153, 0.5);
      color: #ffffff;
    }
    .chip-btn.active {
      background: rgba(236, 72, 153, 0.2);
      border-color: #ec4899;
      color: #f472b6;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border-subtle);
    }
    .required { color: var(--accent-rose); }
    .text-fuchsia { color: #f472b6 !important; }
  `]
})
export class ClothProductsComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);
  showModal = signal<boolean>(false);

  products = signal<ClothProductDetail[]>([]);
  brands = signal<ClothBrand[]>([]);
  categories = signal<ClothCategory[]>([]);
  sizes = signal<ClothSize[]>([]);
  colours = signal<ClothColour[]>([]);
  fabrics = signal<ClothFabric[]>([]);

  searchQuery = '';
  selectedBrandFilter = '';
  selectedCategoryFilter = '';

  expandedProductIds = signal<Set<string>>(new Set<string>());

  newProduct = {
    name: '',
    skuPrefix: '',
    brandId: '',
    categoryId: '',
    fabricId: '',
    gender: "Men's",
    designNumber: 'DS-01',
    hsnCode: '6109',
    gstRate: 5,
    baseMrp: 1499,
    basePurchasePrice: 650,
    baseSellingPrice: 1199,
    minStockLevel: 10,
    selectedSizeIds: [] as string[],
    selectedColourIds: [] as string[]
  };

  ngOnInit(): void {
    this.loadCatalog();
    this.loadMasters();
  }

  loadCatalog(): void {
    this.loading.set(true);
    this.clothService.getProducts(this.searchQuery, this.selectedBrandFilter, this.selectedCategoryFilter).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.data) {
          const data = res.data;
          this.products.set(data);
          // Auto expand first product
          if (data.length > 0) {
            this.expandedProductIds.update(s => new Set(s).add(data[0].id));
          }
        }
      },
      error: () => this.loading.set(false)
    });
  }

  loadMasters(): void {
    this.clothService.getBrands().subscribe(res => { if (res.data) this.brands.set(res.data); });
    this.clothService.getCategories().subscribe(res => { if (res.data) this.categories.set(res.data); });
    this.clothService.getSizes().subscribe(res => { if (res.data) this.sizes.set(res.data); });
    this.clothService.getColours().subscribe(res => { if (res.data) this.colours.set(res.data); });
    this.clothService.getFabrics().subscribe(res => { if (res.data) this.fabrics.set(res.data); });
  }

  onFilterChange(): void {
    this.loadCatalog();
  }

  isExpanded(id: string): boolean {
    return this.expandedProductIds().has(id);
  }

  toggleExpand(id: string): void {
    this.expandedProductIds.update(set => {
      const copy = new Set(set);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });
  }

  totalVariantSkus(): number {
    return this.products().reduce((sum, p) => sum + p.variants.length, 0);
  }

  totalGarmentPieces(): number {
    return this.products().reduce((sum, p) => sum + p.totalStock, 0);
  }

  totalValuation(): number {
    return this.products().reduce((sum, p) => sum + (p.totalStock * p.baseSellingPrice), 0);
  }

  openCreateModal(): void {
    // Pre-select popular sizes and colours
    const defaultSizes = this.sizes().slice(0, 4).map(s => s.id);
    const defaultColours = this.colours().slice(0, 3).map(c => c.id);
    const firstBrand = this.brands()[0]?.id || '';
    const firstCat = this.categories()[0]?.id || '';

    this.newProduct = {
      name: '',
      skuPrefix: '',
      brandId: firstBrand,
      categoryId: firstCat,
      fabricId: '',
      gender: "Men's",
      designNumber: 'DS-' + Math.floor(100 + Math.random() * 900),
      hsnCode: '6109',
      gstRate: 5,
      baseMrp: 1499,
      basePurchasePrice: 650,
      baseSellingPrice: 1199,
      minStockLevel: 10,
      selectedSizeIds: defaultSizes,
      selectedColourIds: defaultColours
    };

    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  isSizeSelected(id: string): boolean {
    return this.newProduct.selectedSizeIds.includes(id);
  }

  toggleSize(id: string): void {
    const idx = this.newProduct.selectedSizeIds.indexOf(id);
    if (idx > -1) this.newProduct.selectedSizeIds.splice(idx, 1);
    else this.newProduct.selectedSizeIds.push(id);
  }

  isColourSelected(id: string): boolean {
    return this.newProduct.selectedColourIds.includes(id);
  }

  toggleColour(id: string): void {
    const idx = this.newProduct.selectedColourIds.indexOf(id);
    if (idx > -1) this.newProduct.selectedColourIds.splice(idx, 1);
    else this.newProduct.selectedColourIds.push(id);
  }

  submitProduct(): void {
    if (!this.newProduct.name || !this.newProduct.skuPrefix || !this.newProduct.brandId || !this.newProduct.categoryId) {
      this.notify.warning('Please fill all required garment fields.');
      return;
    }

    if (this.newProduct.selectedSizeIds.length === 0 || this.newProduct.selectedColourIds.length === 0) {
      this.notify.warning('Please select at least 1 size and 1 colour to generate the variant matrix.');
      return;
    }

    this.submitting.set(true);
    this.clothService.createProductWithVariants(this.newProduct).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.notify.success('Garment Registered', `${res.data?.name} created with ${res.data?.variants?.length} unique variants.`);
        this.closeModal();
        this.loadCatalog();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notify.error('Failed to create garment product', err.error?.message || err.message);
      }
    });
  }

  adjustStock(variant: any, diff: number): void {
    const nextVal = Math.max(0, variant.currentStock + diff);
    this.clothService.updateVariantStock(variant.id, nextVal).subscribe({
      next: () => {
        variant.currentStock = nextVal;
        this.notify.success('Stock Updated', `${variant.sku} balance is now ${nextVal} Pcs.`);
      }
    });
  }
}
