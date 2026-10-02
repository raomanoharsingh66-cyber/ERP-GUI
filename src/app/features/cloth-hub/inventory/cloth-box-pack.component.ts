import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  ClothHubService,
  ClothBoxPack,
  ClothProductDetail,
  CreateClothBoxPackRequest
} from '../../../core/services/cloth-hub.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-cloth-box-pack',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="cloth-box-page animate-fade-in">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; PACKAGING ENGINE</span>
          </div>
          <h1 class="page-title mt-1">Box & Pack Assortment Inventory</h1>
          <p class="page-subtitle">Manage pre-packaged garment master cartons, size-mix assortments, and seamless conversion between boxes and loose showroom stock.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/cloth-hub/inventory/stock" class="btn btn-secondary">
            <span>👕 Loose Stock Matrix</span>
          </a>
          <button (click)="openCreateModal()" class="btn btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Define Box Assortment</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="kpi-strip">
        <div class="glass-card kpi-card">
          <span class="kpi-label">Box Packaging Formats</span>
          <span class="kpi-val text-white">{{ boxPacks().length }}</span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Intact Boxes on Shelf</span>
          <span class="kpi-val text-fuchsia">{{ totalBoxes() }} <small class="unit">Boxes</small></span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Garment Pieces in Boxed Stock</span>
          <span class="kpi-val text-emerald">{{ totalBoxedPieces() }} <small class="unit">Pcs</small></span>
        </div>
        <div class="glass-card kpi-card">
          <span class="kpi-label">Boxed Inventory Value</span>
          <span class="kpi-val text-indigo">₹{{ totalBoxedValue().toLocaleString('en-IN') }}</span>
        </div>
      </div>

      <!-- Box Packs Cards Grid -->
      <div class="grid-box-packs mt-4">
        <div *ngFor="let pack of boxPacks()" class="glass-card pack-card">
          <div class="pack-card-top">
            <div class="pack-badge-icon">📦</div>
            <div class="pack-titles">
              <h3 class="pack-name">{{ pack.packName }}</h3>
              <span class="pack-product-sub">{{ pack.productName }}</span>
            </div>
            <div class="pack-stock-indicator">
              <span class="boxes-count">{{ pack.currentBoxStock }}</span>
              <span class="boxes-lbl">Boxes On Hand</span>
            </div>
          </div>

          <div class="pack-meta-grid">
            <div class="meta-item">
              <span class="m-label">Code / SKU</span>
              <span class="m-value font-mono">{{ pack.packCode }}</span>
            </div>
            <div class="meta-item">
              <span class="m-label">Assortment Capacity</span>
              <span class="m-value">{{ pack.piecesPerPack }} Pcs / Box</span>
            </div>
            <div class="meta-item">
              <span class="m-label">Cost per Box</span>
              <span class="m-value">₹{{ pack.costPrice.toLocaleString('en-IN') }}</span>
            </div>
            <div class="meta-item">
              <span class="m-label">Box MRP</span>
              <span class="m-value text-fuchsia font-bold">₹{{ pack.mrp.toLocaleString('en-IN') }}</span>
            </div>
          </div>

          <!-- Assortment Items Breakdown -->
          <div class="pack-assortment-section">
            <div class="assortment-header">
              <span>Assortment Breakdown (Inside Each Box)</span>
              <span class="assortment-desc">{{ pack.assortmentDescription || 'Custom mix' }}</span>
            </div>
            <div class="items-chips-wrap">
              <div *ngFor="let item of pack.items" class="assortment-chip">
                <span class="chip-variant">{{ item.sizeName }} &bull; {{ item.colourName }}</span>
                <span class="chip-qty">{{ item.quantityPerBox }} pcs</span>
              </div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="pack-actions-bar">
            <button
              class="btn btn-sm btn-outline-fuchsia"
              (click)="openUnpackModal(pack)"
              [disabled]="pack.currentBoxStock <= 0"
              title="Convert intact boxes into loose garments on showroom shelves">
              <span>🔓 Unpack into Loose (Showroom)</span>
            </button>
            <button
              class="btn btn-sm btn-secondary"
              (click)="openPackModal(pack)"
              title="Assemble loose garments into sealed boxes">
              <span>📦 Pack from Loose</span>
            </button>
          </div>
        </div>

        <div *ngIf="boxPacks().length === 0" class="empty-packs-card col-span-all glass-card">
          <span class="empty-icon">📦</span>
          <h3>No Box / Pack Formats Defined Yet</h3>
          <p class="text-muted">Register garment master carton packaging to track boxed inventory and convert to loose stock seamlessly.</p>
          <button (click)="openCreateModal()" class="btn btn-primary mt-3">
            <span>+ Define First Box Pack</span>
          </button>
        </div>
      </div>

      <!-- MODAL 1: DEFINE NEW BOX PACK -->
      <div *ngIf="showCreateModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card wide-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Define Garment Box / Pack Assortment</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Garment Product *</label>
                <select
                  [ngModel]="selectedCreateProductId"
                  (ngModelChange)="onProductSelectedForCreate($event)"
                  class="form-control">
                  <option value="" disabled>-- Select Garment --</option>
                  <option *ngFor="let p of products()" [value]="p.id">
                    {{ p.name }} ({{ p.brandName }})
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Pack / Box Name *</label>
                <input
                  type="text"
                  [(ngModel)]="newPackName"
                  class="form-control"
                  placeholder="e.g. Master Carton of 12 - Men's Polos" />
              </div>

              <div class="form-group">
                <label class="form-label">Pack Code (SKU) *</label>
                <input
                  type="text"
                  [(ngModel)]="newPackCode"
                  class="form-control"
                  placeholder="e.g. BOX-POLO-12"
                  style="text-transform: uppercase;" />
              </div>

              <div class="form-group">
                <label class="form-label">Initial Sealed Boxes on Hand</label>
                <input
                  type="number"
                  [(ngModel)]="newInitialStock"
                  class="form-control"
                  min="0" />
              </div>

              <div class="form-group">
                <label class="form-label">Purchase Cost per Box (₹)</label>
                <input
                  type="number"
                  [(ngModel)]="newCostPrice"
                  class="form-control" />
              </div>

              <div class="form-group">
                <label class="form-label">Box Printed MRP (₹)</label>
                <input
                  type="number"
                  [(ngModel)]="newMrp"
                  class="form-control" />
              </div>
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Assortment Description</label>
              <input
                type="text"
                [(ngModel)]="newAssortmentDesc"
                class="form-control"
                placeholder="e.g. 2xS, 3xM, 4xL, 3xXL in assorted colours" />
            </div>

            <!-- Size-Colour Breakdown Builder -->
            <div class="assortment-builder-box mt-3" *ngIf="selectedProductVariants().length > 0">
              <label class="form-label font-bold text-white">Select Variants & Quantity per Box</label>
              <p class="text-xs text-muted mb-2">Set how many pieces of each size-colour variant are included inside 1 sealed box.</p>

              <div class="builder-variants-grid">
                <div *ngFor="let v of selectedProductVariants()" class="variant-builder-row">
                  <div class="v-info">
                    <span class="v-sku">{{ v.sku }}</span>
                    <span class="v-specs">{{ v.sizeName }} &bull; {{ v.colourName }}</span>
                  </div>
                  <div class="v-qty-input-wrap">
                    <input
                      type="number"
                      min="0"
                      [(ngModel)]="variantQuantities[v.id]"
                      class="qty-input" />
                    <span class="unit">pcs</span>
                  </div>
                </div>
              </div>

              <div class="builder-footer mt-2">
                <span>Total Pieces per Box: <strong>{{ calculateTotalPiecesPerBox() }} Pcs</strong></span>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="!newPackName || !newPackCode || !selectedCreateProductId || calculateTotalPiecesPerBox() === 0"
              (click)="saveBoxPack()">
              Save Box Format
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL 2: UNPACK BOX INTO LOOSE SHOWROOM STOCK -->
      <div *ngIf="showUnpackModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>🔓 Unpack Box into Loose Showroom Stock</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body" *ngIf="activePackForAction">
            <p class="text-sm text-muted mb-3">
              Unpacking converts sealed master boxes into loose individual size-colour garment pieces on hangers/shelves.
            </p>

            <div class="info-strip mb-3">
              <div><strong>Box:</strong> {{ activePackForAction.packName }}</div>
              <div><strong>Available on Shelf:</strong> {{ activePackForAction.currentBoxStock }} boxes</div>
            </div>

            <div class="form-group mb-3">
              <label class="form-label">Number of Boxes to Unpack *</label>
              <input
                type="number"
                min="1"
                [max]="activePackForAction.currentBoxStock"
                [(ngModel)]="actionBoxesCount"
                class="form-control" />
            </div>

            <div class="unpack-preview-summary">
              <span class="summary-line">
                ⚡ Will add <strong>{{ actionBoxesCount * activePackForAction.piecesPerPack }}</strong> loose garment pieces into retail inventory.
              </span>
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Remarks / Note (Optional)</label>
              <input
                type="text"
                [(ngModel)]="actionRemarks"
                class="form-control"
                placeholder="e.g. Showroom floor replenishment" />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="actionBoxesCount <= 0 || (activePackForAction && actionBoxesCount > activePackForAction.currentBoxStock)"
              (click)="executeUnpack()">
              Confirm Unpack
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL 3: PACK LOOSE ITEMS INTO BOXES -->
      <div *ngIf="showPackModal()" class="modal-backdrop" (click)="closeModals()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>📦 Pack Loose Garments into Sealed Box</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>
          <div class="modal-body" *ngIf="activePackForAction">
            <p class="text-sm text-muted mb-3">
              Packing deducts individual variant garments from showroom floor stock and groups them into sealed boxes.
            </p>

            <div class="info-strip mb-3">
              <div><strong>Box:</strong> {{ activePackForAction.packName }}</div>
              <div><strong>Requirement per Box:</strong> {{ activePackForAction.piecesPerPack }} pieces</div>
            </div>

            <div class="form-group mb-3">
              <label class="form-label">Number of Boxes to Assemble *</label>
              <input
                type="number"
                min="1"
                [(ngModel)]="actionBoxesCount"
                class="form-control" />
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Remarks / Note (Optional)</label>
              <input
                type="text"
                [(ngModel)]="actionRemarks"
                class="form-control"
                placeholder="e.g. Boxing for seasonal storage or wholesale dispatch" />
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
            <button
              class="btn btn-primary"
              [disabled]="actionBoxesCount <= 0"
              (click)="executePack()">
              Assemble Boxes
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cloth-box-page {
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

    /* KPI Strip */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
    }

    .glass-card {
      background: rgba(15, 23, 42, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      backdrop-filter: blur(12px);
    }

    .kpi-card {
      padding: 1.15rem 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .kpi-label {
      font-size: 0.725rem;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .kpi-val {
      font-size: 1.5rem;
      font-weight: 800;
    }

    .unit {
      font-size: 0.85rem;
      font-weight: 600;
      color: #94a3b8;
    }

    /* Grid of Packs */
    .grid-box-packs {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
      gap: 1.25rem;
    }

    .pack-card {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      transition: transform 0.2s, border-color 0.2s;
    }

    .pack-card:hover {
      transform: translateY(-2px);
      border-color: rgba(236, 72, 153, 0.35);
    }

    .pack-card-top {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }

    .pack-badge-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: rgba(236, 72, 153, 0.15);
      border: 1px solid rgba(236, 72, 153, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
      flex-shrink: 0;
    }

    .pack-titles {
      flex: 1;
    }

    .pack-name {
      font-size: 1.05rem;
      font-weight: 700;
      color: #ffffff;
    }

    .pack-product-sub {
      font-size: 0.78rem;
      color: #94a3b8;
    }

    .pack-stock-indicator {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      background: rgba(236, 72, 153, 0.1);
      border: 1px solid rgba(236, 72, 153, 0.25);
      padding: 0.35rem 0.65rem;
      border-radius: 8px;
    }

    .boxes-count {
      font-size: 1.2rem;
      font-weight: 800;
      color: #f472b6;
    }

    .boxes-lbl {
      font-size: 0.65rem;
      color: #cbd5e1;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .pack-meta-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
      background: rgba(0, 0, 0, 0.2);
      padding: 0.75rem;
      border-radius: 8px;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .m-label {
      font-size: 0.68rem;
      color: #64748b;
      text-transform: uppercase;
    }

    .m-value {
      font-size: 0.85rem;
      color: #cbd5e1;
      font-weight: 600;
    }

    .pack-assortment-section {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .assortment-header {
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
      color: #94a3b8;
    }

    .assortment-desc {
      color: #ec4899;
      font-weight: 600;
    }

    .items-chips-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .assortment-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      padding: 0.25rem 0.5rem;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
    }

    .chip-variant {
      color: #ffffff;
      font-weight: 600;
    }

    .chip-qty {
      background: rgba(236, 72, 153, 0.2);
      color: #f472b6;
      padding: 0.1rem 0.35rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
    }

    .pack-actions-bar {
      display: flex;
      gap: 0.75rem;
      margin-top: auto;
      padding-top: 0.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    /* Modals */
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

    .wide-modal {
      max-width: 720px;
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

    .modal-body {
      padding: 1.25rem;
      max-height: 75vh;
      overflow-y: auto;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1rem 1.25rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(0, 0, 0, 0.2);
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.85rem;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .form-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #cbd5e1;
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

    .assortment-builder-box {
      background: rgba(0, 0, 0, 0.3);
      padding: 1rem;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .builder-variants-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 0.75rem;
      max-height: 220px;
      overflow-y: auto;
      padding-right: 0.25rem;
    }

    .variant-builder-row {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      padding: 0.5rem 0.65rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .v-info {
      display: flex;
      flex-direction: column;
    }

    .v-sku { font-size: 0.75rem; font-weight: 700; color: #ffffff; }
    .v-specs { font-size: 0.68rem; color: #94a3b8; }

    .v-qty-input-wrap {
      display: flex;
      align-items: center;
      gap: 0.3rem;
    }

    .qty-input {
      width: 48px;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(236, 72, 153, 0.4);
      border-radius: 4px;
      padding: 0.25rem 0.4rem;
      color: #ffffff;
      font-weight: 700;
      text-align: center;
    }

    .builder-footer {
      display: flex;
      justify-content: flex-end;
      font-size: 0.85rem;
      color: #f472b6;
    }

    .info-strip {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 0.75rem;
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .unpack-preview-summary {
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 0.75rem;
      border-radius: 8px;
      color: #34d399;
      font-size: 0.85rem;
    }

    .empty-packs-card {
      padding: 3rem 1.5rem;
      text-align: center;
    }

    .empty-icon { font-size: 3rem; display: block; margin-bottom: 0.75rem; }

    .col-span-all { grid-column: 1 / -1; }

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

    .btn-sm { padding: 0.35rem 0.65rem; font-size: 0.78rem; }

    .btn-primary {
      background: linear-gradient(135deg, #ec4899 0%, #a855f7 100%);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(236, 72, 153, 0.35);
    }

    .btn-primary:hover:not(:disabled) {
      box-shadow: 0 6px 16px rgba(236, 72, 153, 0.5);
      transform: translateY(-1px);
    }

    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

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

    .btn-outline-fuchsia:hover:not(:disabled) {
      background: rgba(236, 72, 153, 0.2);
      color: #ffffff;
    }

    .mt-1 { margin-top: 0.25rem; }
    .mt-2 { margin-top: 0.5rem; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1rem; }
    .mb-2 { margin-bottom: 0.5rem; }
    .mb-3 { margin-bottom: 0.75rem; }
    .text-white { color: #ffffff; }
    .text-fuchsia { color: #f472b6; }
    .text-emerald { color: #34d399; }
    .text-indigo { color: #a5b4fc; }
    .text-muted { color: #94a3b8; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
  `]
})
export class ClothBoxPackComponent implements OnInit {
  private clothService = inject(ClothHubService);
  private notify = inject(NotificationService);

  boxPacks = signal<ClothBoxPack[]>([]);
  products = signal<ClothProductDetail[]>([]);

  // Modals state
  showCreateModal = signal(false);
  showUnpackModal = signal(false);
  showPackModal = signal(false);

  // Create Model
  selectedCreateProductId = '';
  selectedProductVariants = signal<any[]>([]);
  variantQuantities: Record<string, number> = {};
  newPackName = '';
  newPackCode = '';
  newInitialStock = 5;
  newCostPrice = 6000;
  newMrp = 14999;
  newAssortmentDesc = '';

  // Unpack / Pack Action Models
  activePackForAction: ClothBoxPack | null = null;
  actionBoxesCount = 1;
  actionRemarks = '';

  ngOnInit(): void {
    this.loadBoxPacks();
    this.loadProducts();
  }

  loadBoxPacks(): void {
    this.clothService.getBoxPacks().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.boxPacks.set(res.data);
        }
      }
    });
  }

  loadProducts(): void {
    this.clothService.getProducts().subscribe({
      next: (res) => {
        if (res.isSuccess && res.data) {
          this.products.set(res.data);
        }
      }
    });
  }

  totalBoxes(): number {
    return this.boxPacks().reduce((sum, p) => sum + p.currentBoxStock, 0);
  }

  totalBoxedPieces(): number {
    return this.boxPacks().reduce((sum, p) => sum + (p.currentBoxStock * p.piecesPerPack), 0);
  }

  totalBoxedValue(): number {
    return this.boxPacks().reduce((sum, p) => sum + (p.currentBoxStock * p.sellingPrice), 0);
  }

  openCreateModal(): void {
    this.newPackName = '';
    this.newPackCode = '';
    this.newInitialStock = 5;
    this.newCostPrice = 6000;
    this.newMrp = 14999;
    this.newAssortmentDesc = '';
    this.selectedCreateProductId = this.products()[0]?.id || '';
    if (this.selectedCreateProductId) {
      this.onProductSelectedForCreate(this.selectedCreateProductId);
    }
    this.showCreateModal.set(true);
  }

  onProductSelectedForCreate(productId: string): void {
    this.selectedCreateProductId = productId;
    const prod = this.products().find(p => p.id === productId);
    if (prod) {
      this.selectedProductVariants.set(prod.variants);
      this.variantQuantities = {};
      this.newPackName = `Pack of 12 - ${prod.name}`;
      this.newPackCode = `BOX-${prod.skuPrefix}-12`;
      this.newCostPrice = prod.basePurchasePrice * 12;
      this.newMrp = prod.baseMrp * 12;

      // Initialize default quantities (e.g. 1 per variant)
      prod.variants.forEach((v, index) => {
        this.variantQuantities[v.id] = index < 4 ? 3 : 0;
      });
    }
  }

  calculateTotalPiecesPerBox(): number {
    return Object.values(this.variantQuantities).reduce((sum, q) => sum + (Number(q) || 0), 0);
  }

  saveBoxPack(): void {
    const items = Object.entries(this.variantQuantities)
      .filter(([_, qty]) => Number(qty) > 0)
      .map(([variantId, qty]) => ({
        clothProductVariantId: variantId,
        quantityPerBox: Number(qty)
      }));

    if (items.length === 0) {
      this.notify.warning('Please specify at least 1 variant quantity.');
      return;
    }

    const totalPieces = this.calculateTotalPiecesPerBox();

    const req: CreateClothBoxPackRequest = {
      clothProductId: this.selectedCreateProductId,
      packName: this.newPackName.trim(),
      packCode: this.newPackCode.trim().toUpperCase(),
      piecesPerPack: totalPieces,
      costPrice: Number(this.newCostPrice),
      sellingPrice: Number(this.newCostPrice) * 1.35,
      mrp: Number(this.newMrp),
      initialBoxStock: Number(this.newInitialStock),
      assortmentDescription: this.newAssortmentDesc?.trim(),
      items: items
    };

    this.clothService.createBoxPack(req).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success('Box Pack Created', `${res.data?.packName} registered with ${totalPieces} pcs assortment.`);
          this.closeModals();
          this.loadBoxPacks();
        } else {
          this.notify.error(res.message || 'Failed to create box pack');
        }
      },
      error: (err) => this.notify.error('Network Error', err.error?.message || err.message)
    });
  }

  openUnpackModal(pack: ClothBoxPack): void {
    this.activePackForAction = pack;
    this.actionBoxesCount = 1;
    this.actionRemarks = 'Floor inventory replenishment';
    this.showUnpackModal.set(true);
  }

  executeUnpack(): void {
    if (!this.activePackForAction) return;

    this.clothService.unpackBox(
      this.activePackForAction.id,
      this.actionBoxesCount,
      this.actionRemarks
    ).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(
            'Unpacked Successfully',
            `Unpacked ${this.actionBoxesCount} box(es). Added ${this.actionBoxesCount * this.activePackForAction!.piecesPerPack} loose garments to inventory.`
          );
          this.closeModals();
          this.loadBoxPacks();
        } else {
          this.notify.error(res.message || 'Unpack failed');
        }
      },
      error: (err) => this.notify.error('Failed to unpack', err.error?.message || err.message)
    });
  }

  openPackModal(pack: ClothBoxPack): void {
    this.activePackForAction = pack;
    this.actionBoxesCount = 1;
    this.actionRemarks = 'Seasonal box packing';
    this.showPackModal.set(true);
  }

  executePack(): void {
    if (!this.activePackForAction) return;

    this.clothService.packBox(
      this.activePackForAction.id,
      this.actionBoxesCount,
      this.actionRemarks
    ).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.notify.success(
            'Box Assembled',
            `Packed ${this.actionBoxesCount} sealed box(es) from loose garment inventory.`
          );
          this.closeModals();
          this.loadBoxPacks();
        } else {
          this.notify.error(res.message || 'Pack failed');
        }
      },
      error: (err) => this.notify.error('Failed to pack', err.error?.message || err.message)
    });
  }

  closeModals(): void {
    this.showCreateModal.set(false);
    this.showUnpackModal.set(false);
    this.showPackModal.set(false);
    this.activePackForAction = null;
  }
}
