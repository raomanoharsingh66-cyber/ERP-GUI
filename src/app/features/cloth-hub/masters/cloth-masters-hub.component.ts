import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import {
  ClothHubService,
  ClothBrand,
  ClothCategory,
  ClothSize,
  ClothColour,
  ClothFabric
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

type MasterTab = 'brands' | 'categories' | 'sizes' | 'colours' | 'fabrics' | 'barcodes';

@Component({
  selector: 'app-cloth-masters-hub',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-masters-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; MASTERS ARCHITECTURE</span>
          </div>
          <h1 class="page-title mt-1">Clothing Retail Masters Hub</h1>
          <p class="page-subtitle">Configure brands, apparel categories, size standards, colour palettes, fabric compositions, and retail barcode tags.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/masters/products" class="btn btn-secondary">
            <span>👕 Garment Catalog & Matrix</span>
          </a>
          <button (click)="openActiveCreateModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Add New {{ getActiveTabTitle() }}</span>
          </button>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tabs-nav-bar">
        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'brands'"
          (click)="setTab('brands')">
          <span class="tab-icon">🏷️</span>
          <span>Brands</span>
          <span class="tab-badge">{{ brands().length }}</span>
        </button>

        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'categories'"
          (click)="setTab('categories')">
          <span class="tab-icon">📂</span>
          <span>Categories & Genders</span>
          <span class="tab-badge">{{ categories().length }}</span>
        </button>

        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'sizes'"
          (click)="setTab('sizes')">
          <span class="tab-icon">📏</span>
          <span>Sizes</span>
          <span class="tab-badge">{{ sizes().length }}</span>
        </button>

        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'colours'"
          (click)="setTab('colours')">
          <span class="tab-icon">🎨</span>
          <span>Colours & Palettes</span>
          <span class="tab-badge">{{ colours().length }}</span>
        </button>

        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'fabrics'"
          (click)="setTab('fabrics')">
          <span class="tab-icon">🧵</span>
          <span>Fabrics</span>
          <span class="tab-badge">{{ fabrics().length }}</span>
        </button>

        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab() === 'barcodes'"
          (click)="setTab('barcodes')">
          <span class="tab-icon">📟</span>
          <span>Barcode & Tag Generator</span>
        </button>
      </div>

      <!-- TAB 1: BRANDS -->
      <div *ngIf="activeTab() === 'brands'" class="tab-content animate-fade-in">
        <div class="section-top-bar">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search brands by name or code..."
              class="form-control-search" />
          </div>
          <div class="actions">
            <button class="btn btn-sm btn-outline-fuchsia" (click)="loadBrands()">
              <span>🔄 Refresh</span>
            </button>
          </div>
        </div>

        <div class="grid-cards-brands">
          <div *ngFor="let b of filteredBrands()" class="glass-card brand-card">
            <div class="brand-avatar-box">
              <span class="brand-avatar-text">{{ b.code }}</span>
            </div>
            <div class="brand-info">
              <div class="brand-header-line">
                <h3 class="brand-name">{{ b.name }}</h3>
                <span class="status-pill active" *ngIf="b.isActive">Active</span>
              </div>
              <p class="brand-desc">{{ b.description || 'No description added.' }}</p>
              <div class="brand-footer">
                <span class="brand-sku-prefix">Code: <strong>{{ b.code }}</strong></span>
                <span class="brand-count-badge">{{ b.productCount }} Products</span>
              </div>
            </div>
          </div>

          <div *ngIf="filteredBrands().length === 0" class="empty-state-box col-span-all">
            <p class="text-subtle">No brands found matching your search.</p>
          </div>
        </div>
      </div>

      <!-- TAB 2: CATEGORIES -->
      <div *ngIf="activeTab() === 'categories'" class="tab-content animate-fade-in">
        <div class="section-top-bar">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search categories..."
              class="form-control-search" />
          </div>
          <div class="gender-filter-chips">
            <button
              class="chip-btn"
              [class.active]="selectedGenderFilter() === 'ALL'"
              (click)="selectedGenderFilter.set('ALL')">
              All Genders
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedGenderFilter() === 'Mens'"
              (click)="selectedGenderFilter.set('Mens')">
              👔 Mens
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedGenderFilter() === 'Womens'"
              (click)="selectedGenderFilter.set('Womens')">
              👗 Womens
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedGenderFilter() === 'Kids'"
              (click)="selectedGenderFilter.set('Kids')">
              🧸 Kids
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedGenderFilter() === 'Unisex'"
              (click)="selectedGenderFilter.set('Unisex')">
              👥 Unisex
            </button>
          </div>
        </div>

        <div class="table-container glass-card">
          <table class="retail-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Category Code</th>
                <th>Target Gender</th>
                <th>Status</th>
                <th>Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let cat of filteredCategories()">
                <td class="font-medium text-white">
                  <div class="flex-align-center gap-2">
                    <span class="cat-icon-bullet">📁</span>
                    <span>{{ cat.name }}</span>
                  </div>
                </td>
                <td><span class="code-badge">{{ cat.code }}</span></td>
                <td>
                  <span class="gender-badge" [ngClass]="getGenderClass(cat.gender)">
                    {{ cat.gender }}
                  </span>
                </td>
                <td>
                  <span class="status-pill active" *ngIf="cat.isActive">Active</span>
                </td>
                <td>
                  <span class="text-xs text-subtle">Ready for Product Association</span>
                </td>
              </tr>
              <tr *ngIf="filteredCategories().length === 0">
                <td colspan="5" class="text-center py-6 text-subtle">No categories found.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 3: SIZES -->
      <div *ngIf="activeTab() === 'sizes'" class="tab-content animate-fade-in">
        <div class="section-top-bar">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search sizes (e.g. XL, 32, Free)..."
              class="form-control-search" />
          </div>
          <div class="type-filter-chips">
            <button
              class="chip-btn"
              [class.active]="selectedSizeTypeFilter() === 'ALL'"
              (click)="selectedSizeTypeFilter.set('ALL')">
              All Types
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedSizeTypeFilter() === 'Standard'"
              (click)="selectedSizeTypeFilter.set('Standard')">
              Alpha (S, M, L, XL)
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedSizeTypeFilter() === 'Waist'"
              (click)="selectedSizeTypeFilter.set('Waist')">
              Waist / Inseam (28-44)
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedSizeTypeFilter() === 'Kids'"
              (click)="selectedSizeTypeFilter.set('Kids')">
              Kids / Age-wise
            </button>
          </div>
        </div>

        <div class="grid-sizes-display">
          <div *ngFor="let s of filteredSizes()" class="glass-card size-card">
            <div class="size-circle-badge">
              <span>{{ s.name }}</span>
            </div>
            <div class="size-meta">
              <span class="size-code">Code: <strong>{{ s.code }}</strong></span>
              <span class="size-type">{{ s.categoryType }}</span>
              <span class="size-order">Sort Order: #{{ s.sortOrder }}</span>
            </div>
          </div>

          <div *ngIf="filteredSizes().length === 0" class="empty-state-box col-span-all">
            <p class="text-subtle">No sizes found matching your criteria.</p>
          </div>
        </div>
      </div>

      <!-- TAB 4: COLOURS -->
      <div *ngIf="activeTab() === 'colours'" class="tab-content animate-fade-in">
        <div class="section-top-bar">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search colours (Navy, Crimson, Pastel)..."
              class="form-control-search" />
          </div>
          <div class="palette-filter-chips">
            <button
              class="chip-btn"
              [class.active]="selectedPaletteFilter() === 'ALL'"
              (click)="selectedPaletteFilter.set('ALL')">
              All Palettes
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedPaletteFilter() === 'Basic'"
              (click)="selectedPaletteFilter.set('Basic')">
              Basics
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedPaletteFilter() === 'Pastels'"
              (click)="selectedPaletteFilter.set('Pastels')">
              Pastels
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedPaletteFilter() === 'Warm'"
              (click)="selectedPaletteFilter.set('Warm')">
              Warm
            </button>
            <button
              class="chip-btn"
              [class.active]="selectedPaletteFilter() === 'Cool'"
              (click)="selectedPaletteFilter.set('Cool')">
              Cool
            </button>
          </div>
        </div>

        <div class="grid-colours-display">
          <div *ngFor="let col of filteredColours()" class="glass-card colour-card">
            <div class="colour-swatch-box" [style.backgroundColor]="col.hexCode">
              <span class="hex-pill">{{ col.hexCode }}</span>
            </div>
            <div class="colour-meta">
              <h4 class="colour-title">{{ col.name }}</h4>
              <span class="colour-group">{{ col.paletteGroup || 'Basic' }}</span>
            </div>
          </div>

          <div *ngIf="filteredColours().length === 0" class="empty-state-box col-span-all">
            <p class="text-subtle">No colours found matching your criteria.</p>
          </div>
        </div>
      </div>

      <!-- TAB 5: FABRICS -->
      <div *ngIf="activeTab() === 'fabrics'" class="tab-content animate-fade-in">
        <div class="section-top-bar">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search fabrics (Cotton, Denim, Linen)..."
              class="form-control-search" />
          </div>
        </div>

        <div class="table-container glass-card">
          <table class="retail-table">
            <thead>
              <tr>
                <th>Fabric / Material Name</th>
                <th>Composition & GSM Specs</th>
                <th>Usage & Garment Suitability</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let fab of filteredFabrics()">
                <td class="font-medium text-white">
                  <div class="flex-align-center gap-2">
                    <span class="fabric-icon">🧵</span>
                    <span>{{ fab.name }}</span>
                  </div>
                </td>
                <td>
                  <span class="composition-badge">{{ fab.composition || '100% Pure Blend' }}</span>
                </td>
                <td class="text-sm text-subtle">
                  Shirts, Trousers, Kurtis, Suits & Activewear
                </td>
                <td>
                  <span class="status-pill active" *ngIf="fab.isActive">Active</span>
                </td>
              </tr>
              <tr *ngIf="filteredFabrics().length === 0">
                <td colspan="4" class="text-center py-6 text-subtle">No fabrics found.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 6: BARCODE & TAG GENERATOR PREVIEW -->
      <div *ngIf="activeTab() === 'barcodes'" class="tab-content animate-fade-in">
        <div class="barcode-tool-container">
          <div class="glass-card barcode-config-pane">
            <h3 class="config-title">🏷️ Retail Price Tag & Barcode Preview</h3>
            <p class="config-desc">
              Every variant generated in Cloth Hub is automatically assigned an EAN-13 compatible barcode format
              (Prefix 890 + Unique Garment Hash + Checksum) and standardized retail SKU.
            </p>

            <div class="form-grid-tag mt-4">
              <div class="form-group">
                <label class="form-label">Sample Brand</label>
                <input type="text" [(ngModel)]="sampleTagBrand" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Garment Article Name</label>
                <input type="text" [(ngModel)]="sampleTagName" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Size</label>
                <input type="text" [(ngModel)]="sampleTagSize" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Colour</label>
                <input type="text" [(ngModel)]="sampleTagColour" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">MRP (₹)</label>
                <input type="number" [(ngModel)]="sampleTagMrp" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Barcode / EAN</label>
                <input type="text" [(ngModel)]="sampleTagBarcode" class="form-control" />
              </div>
            </div>

            <div class="barcode-test-scanner mt-6">
              <label class="form-label">⚡ Live POS Barcode Scanner Simulator</label>
              <div class="scanner-input-wrap">
                <input
                  type="text"
                  [(ngModel)]="simulatedScanInput"
                  (keyup.enter)="simulateScan()"
                  placeholder="Scan or enter barcode number and press Enter..."
                  class="scanner-input" />
                <button class="btn btn-primary" (click)="simulateScan()">
                  <span>Scan</span>
                </button>
              </div>
              <p *ngIf="scanFeedback()" class="scan-feedback-message animate-fade-in">
                {{ scanFeedback() }}
              </p>
            </div>
          </div>

          <!-- Real Garment Hanging Price Tag Simulator -->
          <div class="hang-tag-preview-pane">
            <div class="garment-hang-tag">
              <div class="tag-hole"></div>
              <div class="tag-brand-title">{{ sampleTagBrand }}</div>
              <div class="tag-subbrand">PREMIUM APPAREL</div>

              <div class="tag-divider"></div>

              <div class="tag-item-name">{{ sampleTagName }}</div>

              <div class="tag-matrix-row">
                <div class="matrix-cell">
                  <span class="m-lbl">SIZE</span>
                  <span class="m-val">{{ sampleTagSize }}</span>
                </div>
                <div class="matrix-cell">
                  <span class="m-lbl">COLOUR</span>
                  <span class="m-val">{{ sampleTagColour }}</span>
                </div>
              </div>

              <div class="tag-price-section">
                <span class="tag-mrp-label">MAX. RETAIL PRICE</span>
                <span class="tag-mrp-val">₹{{ sampleTagMrp.toLocaleString('en-IN') }}.00</span>
                <span class="tag-tax-inclusive">(INCLUSIVE OF ALL TAXES)</span>
              </div>

              <div class="tag-barcode-visual">
                <!-- SVG simulated Barcode Lines -->
                <svg class="barcode-svg" viewBox="0 0 200 45">
                  <rect x="5" y="0" width="3" height="40" fill="#000"/>
                  <rect x="11" y="0" width="2" height="40" fill="#000"/>
                  <rect x="16" y="0" width="4" height="40" fill="#000"/>
                  <rect x="23" y="0" width="1" height="40" fill="#000"/>
                  <rect x="27" y="0" width="3" height="40" fill="#000"/>
                  <rect x="33" y="0" width="5" height="40" fill="#000"/>
                  <rect x="41" y="0" width="2" height="40" fill="#000"/>
                  <rect x="46" y="0" width="4" height="40" fill="#000"/>
                  <rect x="53" y="0" width="1" height="40" fill="#000"/>
                  <rect x="57" y="0" width="3" height="40" fill="#000"/>
                  <rect x="63" y="0" width="2" height="40" fill="#000"/>
                  <rect x="68" y="0" width="5" height="40" fill="#000"/>
                  <rect x="76" y="0" width="2" height="40" fill="#000"/>
                  <rect x="81" y="0" width="3" height="40" fill="#000"/>
                  <rect x="87" y="0" width="4" height="40" fill="#000"/>
                  <rect x="94" y="0" width="1" height="40" fill="#000"/>
                  <rect x="98" y="0" width="3" height="40" fill="#000"/>
                  <rect x="104" y="0" width="2" height="40" fill="#000"/>
                  <rect x="109" y="0" width="5" height="40" fill="#000"/>
                  <rect x="117" y="0" width="3" height="40" fill="#000"/>
                  <rect x="123" y="0" width="1" height="40" fill="#000"/>
                  <rect x="127" y="0" width="4" height="40" fill="#000"/>
                  <rect x="134" y="0" width="2" height="40" fill="#000"/>
                  <rect x="139" y="0" width="3" height="40" fill="#000"/>
                  <rect x="145" y="0" width="5" height="40" fill="#000"/>
                  <rect x="153" y="0" width="2" height="40" fill="#000"/>
                  <rect x="158" y="0" width="4" height="40" fill="#000"/>
                  <rect x="165" y="0" width="1" height="40" fill="#000"/>
                  <rect x="169" y="0" width="3" height="40" fill="#000"/>
                  <rect x="175" y="0" width="4" height="40" fill="#000"/>
                  <rect x="182" y="0" width="2" height="40" fill="#000"/>
                  <rect x="187" y="0" width="3" height="40" fill="#000"/>
                  <rect x="193" y="0" width="4" height="40" fill="#000"/>
                </svg>
                <div class="barcode-number">{{ sampleTagBarcode }}</div>
              </div>

              <div class="tag-footer-info">
                <span>PKD: 10/2026 &bull; MFD BY CLOTH HUB RETAIL</span>
              </div>
            </div>

            <div class="tag-actions mt-3">
              <button class="btn btn-sm btn-outline-fuchsia" (click)="notifyPrintDemo()">
                <span>🖨️ Print Test Tag (Thermal 50x75mm)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- MODALS: ADD BRAND -->
      <div *ngIf="showAddBrandModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add New Clothing Brand</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-3">
              <label class="form-label">Brand Name *</label>
              <input type="text" [(ngModel)]="newBrandName" class="form-control" placeholder="e.g. Raymond, Zara, Manyavar" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Brand Code (2-5 letters) *</label>
              <input type="text" [(ngModel)]="newBrandCode" class="form-control" placeholder="e.g. RAY, ZAR, MNY" style="text-transform: uppercase;" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Description / Tagline</label>
              <textarea [(ngModel)]="newBrandDesc" class="form-control" rows="2" placeholder="e.g. Premium ethnic and formal menswear"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button class="btn btn-primary" (click)="saveBrand()" [disabled]="!newBrandName || !newBrandCode">
              Save Brand
            </button>
          </div>
        </div>
      </div>

      <!-- MODALS: ADD CATEGORY -->
      <div *ngIf="showAddCategoryModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add Apparel Category</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-3">
              <label class="form-label">Category Name *</label>
              <input type="text" [(ngModel)]="newCategoryName" class="form-control" placeholder="e.g. Casual Shirts, Jeans, Kurtis" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Category Code *</label>
              <input type="text" [(ngModel)]="newCategoryCode" class="form-control" placeholder="e.g. CSH, JNS, KRT" style="text-transform: uppercase;" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Target Gender *</label>
              <select [(ngModel)]="newCategoryGender" class="form-control">
                <option value="Mens">Mens</option>
                <option value="Womens">Womens</option>
                <option value="Kids">Kids</option>
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
                <option value="Unisex">Unisex</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button class="btn btn-primary" (click)="saveCategory()" [disabled]="!newCategoryName || !newCategoryCode">
              Save Category
            </button>
          </div>
        </div>
      </div>

      <!-- MODALS: ADD SIZE -->
      <div *ngIf="showAddSizeModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add Apparel Size</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-3">
              <label class="form-label">Size Name / Display *</label>
              <input type="text" [(ngModel)]="newSizeName" class="form-control" placeholder="e.g. XL, 34, 4-5Y, Free" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Size Code *</label>
              <input type="text" [(ngModel)]="newSizeCode" class="form-control" placeholder="e.g. XL, 34, 4Y" style="text-transform: uppercase;" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Size Standard Type *</label>
              <select [(ngModel)]="newSizeCategoryType" class="form-control">
                <option value="Standard">Alpha Standard (XS, S, M, L, XL, XXL)</option>
                <option value="Waist">Numeric Waist / Inseam (28, 30, 32, 34...)</option>
                <option value="Kids">Kids / Age Wise (1-2Y, 3-4Y, 5-6Y...)</option>
                <option value="Custom">Custom / Free Size</option>
              </select>
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Sort Order in Matrix</label>
              <input type="number" [(ngModel)]="newSizeSortOrder" class="form-control" placeholder="10, 20, 30..." />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button class="btn btn-primary" (click)="saveSize()" [disabled]="!newSizeName || !newSizeCode">
              Save Size
            </button>
          </div>
        </div>
      </div>

      <!-- MODALS: ADD COLOUR -->
      <div *ngIf="showAddColourModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add Apparel Colour</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-3">
              <label class="form-label">Colour Name *</label>
              <input type="text" [(ngModel)]="newColourName" class="form-control" placeholder="e.g. Navy Blue, Olive Green, Wine" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Hex Color Code *</label>
              <div class="flex-align-center gap-2">
                <input type="color" [(ngModel)]="newColourHex" class="color-picker-input" />
                <input type="text" [(ngModel)]="newColourHex" class="form-control font-mono" placeholder="#000000" />
              </div>
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Palette Group</label>
              <select [(ngModel)]="newColourGroup" class="form-control">
                <option value="Basic">Basic Essentials (Black, White, Grey, Navy)</option>
                <option value="Pastels">Pastels & Soft Tones</option>
                <option value="Warm">Warm Tones (Red, Orange, Yellow, Coral)</option>
                <option value="Cool">Cool Tones (Blue, Teal, Mint, Emerald)</option>
                <option value="Earth">Earth & Neutral Tones</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button class="btn btn-primary" (click)="saveColour()" [disabled]="!newColourName || !newColourHex">
              Save Colour
            </button>
          </div>
        </div>
      </div>

      <!-- MODALS: ADD FABRIC -->
      <div *ngIf="showAddFabricModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add Fabric Specification</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-3">
              <label class="form-label">Fabric Name *</label>
              <input type="text" [(ngModel)]="newFabricName" class="form-control" placeholder="e.g. 100% Combed Cotton, Denim Twill, Pure Linen" />
            </div>
            <div class="form-group mb-3">
              <label class="form-label">Composition & Blend Specs</label>
              <input type="text" [(ngModel)]="newFabricComposition" class="form-control" placeholder="e.g. 98% Cotton 2% Spandex, 220 GSM" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button class="btn btn-primary" (click)="saveFabric()" [disabled]="!newFabricName">
              Save Fabric
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-masters-page {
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

    /* Tabs Bar */
    .tabs-nav-bar {
      display: flex;
      gap: 0.5rem;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 0.4rem;
      margin-bottom: 1.5rem;
      overflow-x: auto;
    }

    .tab-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #94a3b8;
      background: transparent;
      border: none;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s ease;
    }

    .tab-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.04);
    }

    .tab-btn.active {
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.25) 0%, rgba(168, 85, 247, 0.25) 100%);
      color: #f472b6;
      border: 1px solid rgba(236, 72, 153, 0.4);
    }

    .tab-badge {
      background: rgba(255, 255, 255, 0.1);
      color: #e2e8f0;
      font-size: 0.7rem;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
    }

    .tab-btn.active .tab-badge {
      background: rgba(236, 72, 153, 0.3);
      color: #ffffff;
    }

    /* Top Strip */
    .section-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
      flex-wrap: wrap;
    }

    .search-box {
      position: relative;
      min-width: 320px;
    }

    .search-icon {
      position: absolute;
      left: 0.85rem;
      top: 50%;
      transform: translateY(-50%);
      font-size: 0.85rem;
    }

    .form-control-search {
      width: 100%;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 0.55rem 0.75rem 0.55rem 2.25rem;
      color: #ffffff;
      font-size: 0.85rem;
      outline: none;
      transition: border-color 0.2s;
    }

    .form-control-search:focus {
      border-color: #ec4899;
    }

    .chip-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      border-radius: 999px;
      padding: 0.35rem 0.8rem;
      font-size: 0.78rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
      margin-left: 0.25rem;
    }

    .chip-btn.active, .chip-btn:hover {
      background: rgba(236, 72, 153, 0.15);
      border-color: rgba(236, 72, 153, 0.4);
      color: #f472b6;
    }

    /* Cards & Grids */
    .glass-card {
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      backdrop-filter: blur(12px);
    }

    .grid-cards-brands {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.25rem;
    }

    .brand-card {
      padding: 1.25rem;
      display: flex;
      gap: 1rem;
      transition: transform 0.2s, border-color 0.2s;
    }

    .brand-card:hover {
      transform: translateY(-2px);
      border-color: rgba(236, 72, 153, 0.35);
    }

    .brand-avatar-box {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.25), rgba(168, 85, 247, 0.25));
      border: 1px solid rgba(236, 72, 153, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 1rem;
      color: #f472b6;
      flex-shrink: 0;
    }

    .brand-info {
      flex: 1;
    }

    .brand-header-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .brand-name {
      font-size: 1.05rem;
      font-weight: 700;
      color: #ffffff;
    }

    .brand-desc {
      font-size: 0.8rem;
      color: #94a3b8;
      margin: 0.35rem 0 0.75rem;
      line-height: 1.4;
    }

    .brand-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.75rem;
      color: #64748b;
    }

    .brand-count-badge {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      color: #e2e8f0;
      font-weight: 600;
    }

    /* Sizes Grid */
    .grid-sizes-display {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 1rem;
    }

    .size-card {
      padding: 1.15rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      transition: all 0.2s;
    }

    .size-card:hover {
      border-color: rgba(236, 72, 153, 0.4);
      background: rgba(236, 72, 153, 0.04);
    }

    .size-circle-badge {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 0.95rem;
      color: #ffffff;
      flex-shrink: 0;
    }

    .size-meta {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .size-code {
      font-size: 0.8rem;
      color: #e2e8f0;
    }

    .size-type {
      font-size: 0.72rem;
      color: #ec4899;
      font-weight: 600;
    }

    .size-order {
      font-size: 0.7rem;
      color: #64748b;
    }

    /* Colours Grid */
    .grid-colours-display {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 1rem;
    }

    .colour-card {
      padding: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      transition: all 0.2s;
    }

    .colour-card:hover {
      border-color: rgba(236, 72, 153, 0.4);
      transform: translateY(-2px);
    }

    .colour-swatch-box {
      height: 64px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.15);
      display: flex;
      align-items: flex-end;
      padding: 0.4rem;
      box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.3);
    }

    .hex-pill {
      background: rgba(0, 0, 0, 0.65);
      color: #ffffff;
      font-family: monospace;
      font-size: 0.7rem;
      padding: 0.15rem 0.35rem;
      border-radius: 4px;
    }

    .colour-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .colour-title {
      font-size: 0.9rem;
      font-weight: 600;
      color: #ffffff;
    }

    .colour-group {
      font-size: 0.72rem;
      color: #94a3b8;
    }

    /* Table Styles */
    .table-container {
      overflow-x: auto;
    }

    .retail-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    .retail-table th {
      padding: 0.85rem 1rem;
      background: rgba(0, 0, 0, 0.3);
      color: #94a3b8;
      font-size: 0.78rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .retail-table td {
      padding: 0.9rem 1rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      font-size: 0.85rem;
    }

    .code-badge {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      font-family: monospace;
      padding: 0.2rem 0.45rem;
      border-radius: 4px;
      font-size: 0.8rem;
      color: #cbd5e1;
    }

    .gender-badge {
      display: inline-block;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
    }

    .gender-mens { background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.3); }
    .gender-womens { background: rgba(236, 72, 153, 0.15); color: #f472b6; border: 1px solid rgba(236, 72, 153, 0.3); }
    .gender-kids { background: rgba(234, 179, 8, 0.15); color: #facc15; border: 1px solid rgba(234, 179, 8, 0.3); }
    .gender-unisex { background: rgba(168, 85, 247, 0.15); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.3); }

    .composition-badge {
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.25);
      color: #a5b4fc;
      padding: 0.25rem 0.5rem;
      border-radius: 6px;
      font-size: 0.8rem;
    }

    .status-pill {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.2rem 0.5rem;
      border-radius: 999px;
    }

    .status-pill.active {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    /* Barcode Tool Pane */
    .barcode-tool-container {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 1.5rem;
      align-items: start;
    }

    .barcode-config-pane {
      padding: 1.5rem;
    }

    .config-title {
      font-size: 1.25rem;
      font-weight: 700;
      color: #ffffff;
    }

    .config-desc {
      font-size: 0.85rem;
      color: #94a3b8;
      margin-top: 0.35rem;
      line-height: 1.5;
    }

    .form-grid-tag {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }

    .scanner-input-wrap {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.35rem;
    }

    .scanner-input {
      flex: 1;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(236, 72, 153, 0.4);
      border-radius: 8px;
      padding: 0.6rem 0.85rem;
      color: #ffffff;
      font-family: monospace;
      font-size: 0.95rem;
    }

    .scan-feedback-message {
      margin-top: 0.5rem;
      font-size: 0.85rem;
      font-weight: 600;
      color: #34d399;
      background: rgba(16, 185, 129, 0.1);
      padding: 0.5rem 0.75rem;
      border-radius: 6px;
      border: 1px solid rgba(16, 185, 129, 0.25);
    }

    /* Garment Hang Tag Physical Simulator */
    .hang-tag-preview-pane {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .garment-hang-tag {
      width: 250px;
      background: #ffffff;
      color: #111827;
      border-radius: 12px;
      padding: 1.25rem 1rem;
      box-shadow: 0 20px 30px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      align-items: center;
      position: relative;
    }

    .tag-hole {
      width: 14px;
      height: 14px;
      background: #0f172a;
      border-radius: 50%;
      border: 2px solid #cbd5e1;
      margin-bottom: 0.75rem;
    }

    .tag-brand-title {
      font-size: 1.15rem;
      font-weight: 900;
      letter-spacing: 0.1em;
      color: #000000;
      text-transform: uppercase;
    }

    .tag-subbrand {
      font-size: 0.6rem;
      letter-spacing: 0.2em;
      color: #64748b;
      font-weight: 700;
      margin-top: 0.1rem;
    }

    .tag-divider {
      width: 100%;
      height: 1px;
      background: #e2e8f0;
      margin: 0.75rem 0;
    }

    .tag-item-name {
      font-size: 0.85rem;
      font-weight: 700;
      text-align: center;
      color: #1e293b;
      margin-bottom: 0.75rem;
    }

    .tag-matrix-row {
      display: flex;
      width: 100%;
      justify-content: space-around;
      background: #f8fafc;
      padding: 0.4rem;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      margin-bottom: 0.75rem;
    }

    .matrix-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .m-lbl {
      font-size: 0.6rem;
      font-weight: 700;
      color: #94a3b8;
    }

    .m-val {
      font-size: 0.9rem;
      font-weight: 800;
      color: #0f172a;
    }

    .tag-price-section {
      text-align: center;
      margin-bottom: 0.75rem;
    }

    .tag-mrp-label {
      display: block;
      font-size: 0.6rem;
      letter-spacing: 0.1em;
      color: #64748b;
      font-weight: 700;
    }

    .tag-mrp-val {
      font-size: 1.35rem;
      font-weight: 900;
      color: #b91c1c;
      letter-spacing: -0.02em;
    }

    .tag-tax-inclusive {
      display: block;
      font-size: 0.55rem;
      color: #94a3b8;
      font-weight: 600;
    }

    .tag-barcode-visual {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
    }

    .barcode-svg {
      width: 90%;
      height: 38px;
    }

    .barcode-number {
      font-family: monospace;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.15em;
      color: #000000;
      margin-top: 0.2rem;
    }

    .tag-footer-info {
      font-size: 0.52rem;
      color: #94a3b8;
      font-weight: 700;
      margin-top: 0.75rem;
      text-align: center;
    }

    /* Common Form & Modal Elements */
    .form-label {
      display: block;
      font-size: 0.78rem;
      font-weight: 600;
      color: #cbd5e1;
      margin-bottom: 0.35rem;
    }

    .form-control {
      width: 100%;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      color: #ffffff;
      font-size: 0.85rem;
      outline: none;
    }

    .form-control:focus {
      border-color: #ec4899;
    }

    .color-picker-input {
      width: 44px;
      height: 36px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 6px;
      cursor: pointer;
      background: transparent;
    }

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

    .btn-sm {
      padding: 0.35rem 0.65rem;
      font-size: 0.78rem;
    }

    .btn-primary {
      background: linear-gradient(135deg, #ec4899 0%, #a855f7 100%);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(236, 72, 153, 0.35);
    }

    .btn-primary:hover:not(:disabled) {
      box-shadow: 0 6px 16px rgba(236, 72, 153, 0.5);
      transform: translateY(-1px);
    }

    .btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #ffffff;
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    .btn-outline-fuchsia {
      background: rgba(236, 72, 153, 0.1);
      border: 1px solid rgba(236, 72, 153, 0.35);
      color: #f472b6;
    }

    .btn-outline-fuchsia:hover {
      background: rgba(236, 72, 153, 0.2);
      color: #ffffff;
    }

    /* Modal Backdrop */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal-card {
      width: 100%;
      max-width: 480px;
      background: #0f172a;
      border: 1px solid rgba(236, 72, 153, 0.3);
      border-radius: 14px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.15rem 1.25rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .modal-header h3 {
      font-size: 1.1rem;
      font-weight: 700;
      color: #ffffff;
    }

    .close-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 1.1rem;
      cursor: pointer;
    }

    .close-btn:hover {
      color: #ffffff;
    }

    .modal-body {
      padding: 1.25rem;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1rem 1.25rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(0, 0, 0, 0.2);
    }

    .empty-state-box {
      text-align: center;
      padding: 3rem 1rem;
    }

    .col-span-all {
      grid-column: 1 / -1;
    }

    .flex-align-center {
      display: flex;
      align-items: center;
    }

    .gap-2 { gap: 0.5rem; }
    .mt-1 { margin-top: 0.25rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1rem; }
    .mt-6 { margin-top: 1.5rem; }
    .mb-3 { margin-bottom: 0.75rem; }
    .text-white { color: #ffffff; }
    .text-subtle { color: #94a3b8; }
    .font-mono { font-family: monospace; }
  `]
})
export class ClothMastersHubComponent implements OnInit {
  private clothHubService = inject(ClothHubService);
  private notify = inject(NotificationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  activeTab = signal<MasterTab>('brands');
  searchQuery = '';

  // Data signals
  brands = signal<ClothBrand[]>([]);
  categories = signal<ClothCategory[]>([]);
  sizes = signal<ClothSize[]>([]);
  colours = signal<ClothColour[]>([]);
  fabrics = signal<ClothFabric[]>([]);

  // Filter signals
  selectedGenderFilter = signal<string>('ALL');
  selectedSizeTypeFilter = signal<string>('ALL');
  selectedPaletteFilter = signal<string>('ALL');

  // Modals state
  showAddBrandModal = signal(false);
  showAddCategoryModal = signal(false);
  showAddSizeModal = signal(false);
  showAddColourModal = signal(false);
  showAddFabricModal = signal(false);

  // Form Models - Brand
  newBrandName = '';
  newBrandCode = '';
  newBrandDesc = '';

  // Form Models - Category
  newCategoryName = '';
  newCategoryCode = '';
  newCategoryGender = 'Mens';

  // Form Models - Size
  newSizeName = '';
  newSizeCode = '';
  newSizeCategoryType = 'Standard';
  newSizeSortOrder = 10;

  // Form Models - Colour
  newColourName = '';
  newColourHex = '#2563eb';
  newColourGroup = 'Basic';

  // Form Models - Fabric
  newFabricName = '';
  newFabricComposition = '100% Cotton';

  // Tag Simulation Models
  sampleTagBrand = 'ZARA MAN';
  sampleTagName = 'Premium Linen Slim Fit Shirt';
  sampleTagSize = 'L (40)';
  sampleTagColour = 'Sky Blue';
  sampleTagMrp = 2499;
  sampleTagBarcode = '8901234567890';
  simulatedScanInput = '';
  scanFeedback = signal<string | null>(null);

  // Computed Filters
  filteredBrands = computed(() => {
    const q = this.searchQuery.toLowerCase();
    return this.brands().filter(b =>
      !q || b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  });

  filteredCategories = computed(() => {
    const q = this.searchQuery.toLowerCase();
    const g = this.selectedGenderFilter();
    return this.categories().filter(c => {
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
      const matchG = g === 'ALL' || c.gender.toLowerCase() === g.toLowerCase();
      return matchQ && matchG;
    });
  });

  filteredSizes = computed(() => {
    const q = this.searchQuery.toLowerCase();
    const t = this.selectedSizeTypeFilter();
    return this.sizes().filter(s => {
      const matchQ = !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
      const matchT = t === 'ALL' || s.categoryType.toLowerCase() === t.toLowerCase();
      return matchQ && matchT;
    });
  });

  filteredColours = computed(() => {
    const q = this.searchQuery.toLowerCase();
    const p = this.selectedPaletteFilter();
    return this.colours().filter(col => {
      const matchQ = !q || col.name.toLowerCase().includes(q) || col.hexCode.toLowerCase().includes(q);
      const matchP = p === 'ALL' || (col.paletteGroup && col.paletteGroup.toLowerCase() === p.toLowerCase());
      return matchQ && matchP;
    });
  });

  filteredFabrics = computed(() => {
    const q = this.searchQuery.toLowerCase();
    return this.fabrics().filter(f =>
      !q || f.name.toLowerCase().includes(q) || (f.composition && f.composition.toLowerCase().includes(q))
    );
  });

  ngOnInit() {
    this.detectTabFromUrl();
    this.loadAllMasters();
  }

  detectTabFromUrl() {
    const currentUrl = this.router.url;
    if (currentUrl.includes('/masters/brands')) this.activeTab.set('brands');
    else if (currentUrl.includes('/masters/categories')) this.activeTab.set('categories');
    else if (currentUrl.includes('/masters/sizes')) this.activeTab.set('sizes');
    else if (currentUrl.includes('/masters/colours')) this.activeTab.set('colours');
    else if (currentUrl.includes('/masters/designs') || currentUrl.includes('/masters/barcodes')) this.activeTab.set('barcodes');
    else if (currentUrl.includes('/masters/fabrics')) this.activeTab.set('fabrics');
  }

  setTab(tab: MasterTab) {
    this.activeTab.set(tab);
    this.searchQuery = '';
  }

  getActiveTabTitle(): string {
    switch (this.activeTab()) {
      case 'brands': return 'Brand';
      case 'categories': return 'Category';
      case 'sizes': return 'Size';
      case 'colours': return 'Colour';
      case 'fabrics': return 'Fabric';
      case 'barcodes': return 'Retail Tag';
      default: return 'Item';
    }
  }

  openActiveCreateModal() {
    switch (this.activeTab()) {
      case 'brands':
        this.newBrandName = '';
        this.newBrandCode = '';
        this.newBrandDesc = '';
        this.showAddBrandModal.set(true);
        break;
      case 'categories':
        this.newCategoryName = '';
        this.newCategoryCode = '';
        this.showAddCategoryModal.set(true);
        break;
      case 'sizes':
        this.newSizeName = '';
        this.newSizeCode = '';
        this.newSizeSortOrder = this.sizes().length * 10 + 10;
        this.showAddSizeModal.set(true);
        break;
      case 'colours':
        this.newColourName = '';
        this.newColourHex = '#2563eb';
        this.showAddColourModal.set(true);
        break;
      case 'fabrics':
        this.newFabricName = '';
        this.newFabricComposition = '100% Cotton';
        this.showAddFabricModal.set(true);
        break;
      case 'barcodes':
        this.notify.info('Select garment catalog to generate live EAN-13 retail tags.');
        break;
    }
  }

  closeModals() {
    this.showAddBrandModal.set(false);
    this.showAddCategoryModal.set(false);
    this.showAddSizeModal.set(false);
    this.showAddColourModal.set(false);
    this.showAddFabricModal.set(false);
  }

  loadAllMasters() {
    this.loadBrands();
    this.loadCategories();
    this.loadSizes();
    this.loadColours();
    this.loadFabrics();
  }

  loadBrands() {
    this.clothHubService.getBrands().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.brands.set(res.data);
        }
      }
    });
  }

  loadCategories() {
    this.clothHubService.getCategories().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.categories.set(res.data);
        }
      }
    });
  }

  loadSizes() {
    this.clothHubService.getSizes().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.sizes.set(res.data);
        }
      }
    });
  }

  loadColours() {
    this.clothHubService.getColours().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.colours.set(res.data);
        }
      }
    });
  }

  loadFabrics() {
    this.clothHubService.getFabrics().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.fabrics.set(res.data);
        }
      }
    });
  }

  saveBrand() {
    if (!this.newBrandName || !this.newBrandCode) return;
    this.clothHubService.createBrand({
      name: this.newBrandName.trim(),
      code: this.newBrandCode.trim().toUpperCase(),
      description: this.newBrandDesc?.trim()
    }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(`Brand "${this.newBrandName}" registered successfully!`);
          this.closeModals();
          this.loadBrands();
        } else {
          this.notify.error(res.message || 'Failed to register brand');
        }
      },
      error: () => this.notify.error('Network error creating brand')
    });
  }

  saveCategory() {
    if (!this.newCategoryName || !this.newCategoryCode) return;
    this.clothHubService.createCategory({
      name: this.newCategoryName.trim(),
      code: this.newCategoryCode.trim().toUpperCase(),
      gender: this.newCategoryGender
    }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(`Category "${this.newCategoryName}" saved!`);
          this.closeModals();
          this.loadCategories();
        } else {
          this.notify.error(res.message || 'Failed to save category');
        }
      },
      error: () => this.notify.error('Network error creating category')
    });
  }

  saveSize() {
    if (!this.newSizeName || !this.newSizeCode) return;
    this.clothHubService.createSize({
      name: this.newSizeName.trim(),
      code: this.newSizeCode.trim().toUpperCase(),
      categoryType: this.newSizeCategoryType,
      sortOrder: Number(this.newSizeSortOrder) || 10
    }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(`Size "${this.newSizeName}" registered!`);
          this.closeModals();
          this.loadSizes();
        } else {
          this.notify.error(res.message || 'Failed to save size');
        }
      },
      error: () => this.notify.error('Network error creating size')
    });
  }

  saveColour() {
    if (!this.newColourName || !this.newColourHex) return;
    this.clothHubService.createColour({
      name: this.newColourName.trim(),
      hexCode: this.newColourHex,
      paletteGroup: this.newColourGroup
    }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(`Colour "${this.newColourName}" added to palette!`);
          this.closeModals();
          this.loadColours();
        } else {
          this.notify.error(res.message || 'Failed to save colour');
        }
      },
      error: () => this.notify.error('Network error creating colour')
    });
  }

  saveFabric() {
    if (!this.newFabricName) return;
    this.clothHubService.createFabric({
      name: this.newFabricName.trim(),
      composition: this.newFabricComposition?.trim()
    }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(`Fabric "${this.newFabricName}" registered!`);
          this.closeModals();
          this.loadFabrics();
        } else {
          this.notify.error(res.message || 'Failed to save fabric');
        }
      },
      error: () => this.notify.error('Network error creating fabric')
    });
  }

  getGenderClass(gender: string): string {
    switch (gender?.toLowerCase()) {
      case 'mens': return 'gender-mens';
      case 'womens': return 'gender-womens';
      case 'kids':
      case 'boys':
      case 'girls': return 'gender-kids';
      default: return 'gender-unisex';
    }
  }

  simulateScan() {
    const input = this.simulatedScanInput?.trim();
    if (!input) {
      this.scanFeedback.set('⚠️ Please enter or scan a barcode.');
      return;
    }

    if (input === this.sampleTagBarcode) {
      this.scanFeedback.set(`✅ Barcode [${input}] identified: "${this.sampleTagName}" (Size: ${this.sampleTagSize}, Col: ${this.sampleTagColour}) — ₹${this.sampleTagMrp}`);
    } else {
      this.scanFeedback.set(`🔍 Scanned barcode: [${input}]. Ready for POS instant lookup & cart dispatch!`);
    }
  }

  notifyPrintDemo() {
    this.notify.info(`Dispatching thermal print job for SKU barcode [${this.sampleTagBarcode}] to POS label printer...`);
  }
}
