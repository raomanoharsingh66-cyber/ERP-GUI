import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ModuleContextService } from '../../core/services/module-context.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-module-selection',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="module-entry-wrapper animate-fade-in">
      <!-- Background Ambient Glows -->
      <div class="ambient-glow glow-indigo"></div>
      <div class="ambient-glow glow-fuchsia"></div>

      <!-- Top Bar -->
      <header class="entry-header">
        <div class="brand-group">
          <div class="brand-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <span class="brand-name">BizFlow Ecosystem</span>
            <span class="brand-tag">Multi-Industry Business Suite</span>
          </div>
        </div>

        <div class="user-action-pill">
          <div class="user-circle">{{ userInitials() }}</div>
          <span class="user-label">{{ userName() }}</span>
          <button (click)="logout()" class="logout-btn" title="Sign Out">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      <!-- Center Content -->
      <main class="entry-main">
        <div class="hero-text-block">
          <span class="badge-pill">Select Workspace</span>
          <h1 class="entry-title">Choose Your Business Module</h1>
          <p class="entry-subtitle">
            Select the specialized operating environment for your daily workflow. You can seamlessly switch between workspaces at any time.
          </p>
        </div>

        <!-- Core Modules Grid -->
        <div class="modules-grid">
          <!-- Card 0: Simple Shop (Recommended for Small Shops) -->
          <div class="glass-card module-card module-shop" (click)="openSimpleShop()">
            <div class="card-badge badge-shop-card">Recommended • Easy UI</div>

            <div class="card-icon-wrap icon-shop-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-8 h-8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 9l1-5h16l1 5M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M9 20v-6h6v6" />
              </svg>
            </div>

            <h2 class="card-title">Simple Shop</h2>
            <p class="card-desc">
              Clean, normal, easy-to-use billing & stock software built for small shop owners—no confusing accounting or complex screens.
            </p>

            <ul class="feature-bullets">
              <li>
                <span class="check-icon check-shop">✓</span> Quick Sales Bill & Print Receipt
              </li>
              <li>
                <span class="check-icon check-shop">✓</span> Easy Stock Add & Low Stock Alerts
              </li>
              <li>
                <span class="check-icon check-shop">✓</span> Simple Purchase Entry
              </li>
              <li>
                <span class="check-icon check-shop">✓</span> Master All (Products, Categories, Customers, Suppliers)
              </li>
              <li>
                <span class="check-icon check-shop">✓</span> Daily & Monthly Simple Reports
              </li>
            </ul>

            <div class="card-action">
              <button class="btn btn-shop-launch w-full launch-btn">
                <span>Open Simple Shop</span>
                <span class="arrow-right">&rarr;</span>
              </button>
            </div>
          </div>

          <!-- Card 0B: Restaurant -->
          <div class="glass-card module-card module-restaurant" (click)="openRestaurant()">
            <div class="card-badge badge-restaurant-card">Food &amp; Cafe</div>

            <div class="card-icon-wrap icon-restaurant-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-8 h-8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 3v7a3 3 0 003 3v8m4-18v18m5-18v7a3 3 0 01-3 3v8m6-18v18" />
              </svg>
            </div>

            <h2 class="card-title">Restaurant</h2>
            <p class="card-desc">
              Easy table management, KOT kitchen tickets, takeaway billing, and menu management for restaurants &amp; cafes.
            </p>

            <ul class="feature-bullets">
              <li><span class="check-icon">✓</span> Live Table Grid (Free / Occupied)</li>
              <li><span class="check-icon">✓</span> Dine-In, Takeaway &amp; Delivery POS</li>
              <li><span class="check-icon">✓</span> Kitchen Order Ticket (KOT) &amp; A4 Bill Print</li>
              <li><span class="check-icon">✓</span> Kitchen Display Screen (KDS)</li>
              <li><span class="check-icon">✓</span> Menu Master &amp; Daily Reports</li>
            </ul>

            <div class="card-action">
              <button class="btn btn-restaurant-launch w-full launch-btn">
                <span>Open Restaurant</span>
                <span class="arrow-right">&rarr;</span>
              </button>
            </div>
          </div>

          <!-- Card 0C: BUSY Accounting -->
          <div class="glass-card module-card module-busy" (click)="openBusy()">
            <div class="card-badge badge-busy-card">GST &amp; Double-Entry</div>

            <div class="card-icon-wrap icon-busy-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-8 h-8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>

            <h2 class="card-title">BUSY Accounting</h2>
            <p class="card-desc">
              Complete Indian GST billing, 14 double-entry vouchers, multi-company &amp; financial year accounting, Trial Balance, P&amp;L, and Balance Sheet.
            </p>

            <ul class="feature-bullets">
              <li><span class="check-icon">✓</span> Multi-Company &amp; Financial Year</li>
              <li><span class="check-icon">✓</span> Account Groups, Ledgers &amp; Items</li>
              <li><span class="check-icon">✓</span> 14 Vouchers (Sales, Purchase, Payment, Receipt, JV...)</li>
              <li><span class="check-icon">✓</span> GSTR-1 / GSTR-3B &amp; Trial Balance / P&amp;L / BS</li>
            </ul>

            <div class="card-action">
              <button class="btn btn-busy-launch w-full launch-btn">
                <span>Open BUSY Accounting</span>
                <span class="arrow-right">&rarr;</span>
              </button>
            </div>
          </div>

          <!-- Card 1: BizFlow ERP -->
          <div class="glass-card module-card module-bizflow" (click)="openBizFlow()">
            <div class="card-badge">General Enterprise</div>
            
            <div class="card-icon-wrap icon-bizflow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-8 h-8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>

            <h2 class="card-title">BizFlow ERP</h2>
            <p class="card-desc">
              Comprehensive enterprise resource planning for general manufacturing, wholesale distribution, corporate invoicing, and multi-ledger accounting.
            </p>

            <ul class="feature-bullets">
              <li>
                <span class="check-icon">✓</span> Multi-Warehouse Stock & Lot Tracking
              </li>
              <li>
                <span class="check-icon">✓</span> Commercial GST Tax Invoices & Billing
              </li>
              <li>
                <span class="check-icon">✓</span> Purchase Orders & Goods Receipt Notes (GRN)
              </li>
              <li>
                <span class="check-icon">✓</span> Double-Entry General Ledger & Trial Balance
              </li>
              <li>
                <span class="check-icon">✓</span> AI Smart Purchase Assistant & Auto-Reorder
              </li>
            </ul>

            <div class="card-action">
              <button class="btn btn-primary w-full launch-btn">
                <span>Open BizFlow ERP</span>
                <span class="arrow-right">&rarr;</span>
              </button>
            </div>
          </div>

          <!-- Card 2: Cloth Hub -->
          <div class="glass-card module-card module-clothhub" (click)="openClothHub()">
            <div class="card-badge badge-retail">Fashion & Retail</div>

            <div class="card-icon-wrap icon-clothhub">
              <!-- Hanger / Garment retail icon -->
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-8 h-8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4a3 3 0 00-3 3c0 .8.3 1.5.8 2.1L3 17a1 1 0 00.8 1.6h16.4a1 1 0 00.8-1.6l-6.8-7.9c.5-.6.8-1.3.8-2.1a3 3 0 00-3-3z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 11v7" />
              </svg>
            </div>

            <h2 class="card-title">Cloth Hub</h2>
            <p class="card-desc">
              Dedicated garment retail & boutique management system optimized for clothing shops, readymade apparel stores, and textile distributors.
            </p>

            <ul class="feature-bullets">
              <li>
                <span class="check-icon text-fuchsia">✓</span> Size $\times$ Colour Stock Matrix & Barcoding
              </li>
              <li>
                <span class="check-icon text-fuchsia">✓</span> Box-Wise & Pack-Wise Assortment Inward
              </li>
              <li>
                <span class="check-icon text-fuchsia">✓</span> High-Speed POS Billing & Thermal Printing
              </li>
              <li>
                <span class="check-icon text-fuchsia">✓</span> Garment Size Exchanges & Sales Return Ledger
              </li>
              <li>
                <span class="check-icon text-fuchsia">✓</span> Brand-Wise Sales & Variant Profit Valuation
              </li>
            </ul>

            <div class="card-action">
              <button class="btn btn-clothhub w-full launch-btn">
                <span>Open Cloth Hub</span>
                <span class="arrow-right">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <!-- Footer Note -->
      <footer class="entry-footer">
        <span>BizFlow ERP & Cloth Hub Retail Suite &bull; Multi-Tenant Database Architecture &bull; Powered by .NET 9 & Angular 19</span>
      </footer>
    </div>
  `,
  styles: [`
    .module-entry-wrapper {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow-x: hidden;
      background: radial-gradient(circle at 50% 20%, #111827 0%, #06090e 100%);
      color: var(--text-primary);
      padding: 1.5rem 2.5rem;
    }
    .ambient-glow {
      position: absolute;
      width: 500px;
      height: 500px;
      border-radius: 50%;
      filter: blur(140px);
      opacity: 0.15;
      pointer-events: none;
      z-index: 0;
    }
    .glow-indigo {
      top: -100px;
      left: 10%;
      background: #6366f1;
    }
    .glow-fuchsia {
      bottom: 50px;
      right: 10%;
      background: #ec4899;
    }
    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: relative;
      z-index: 10;
    }
    .brand-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand-icon {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: var(--primary-gradient);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);
    }
    .brand-name {
      display: block;
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: #fff;
    }
    .brand-tag {
      display: block;
      font-size: 0.725rem;
      color: var(--text-muted);
    }
    .user-action-pill {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      padding: 0.35rem 0.75rem 0.35rem 0.4rem;
      border-radius: 9999px;
    }
    .user-circle {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #4f46e5;
      color: #fff;
      font-weight: 700;
      font-size: 0.75rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .user-label {
      font-size: 0.8rem;
      font-weight: 600;
    }
    .logout-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      display: flex;
      align-items: center;
      margin-left: 0.25rem;
      transition: color 0.2s;
    }
    .logout-btn:hover {
      color: var(--accent-rose);
    }
    .entry-main {
      max-width: 1240px;
      margin: 1.5rem auto;
      width: 100%;
      position: relative;
      z-index: 10;
    }
    .hero-text-block {
      text-align: center;
      margin-bottom: 2.5rem;
    }
    .badge-pill {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.3);
      color: #818cf8;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 0.75rem;
    }
    .entry-title {
      font-size: 2.25rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #ffffff;
      margin: 0;
    }
    .entry-subtitle {
      max-width: 600px;
      margin: 0.65rem auto 0;
      color: var(--text-secondary);
      font-size: 0.925rem;
      line-height: 1.5;
    }
    .modules-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
      gap: 1.5rem;
    }
    @media (max-width: 768px) {
      .modules-grid {
        grid-template-columns: 1fr;
      }
    }
    .module-card {
      padding: 2.25rem;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      cursor: pointer;
      position: relative;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(17, 24, 39, 0.6);
      backdrop-filter: blur(16px);
    }
    .module-card:hover {
      transform: translateY(-6px);
      box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.6);
    }
    .module-shop {
      border-color: rgba(37, 99, 235, 0.35);
    }
    .module-shop:hover {
      border-color: rgba(59, 130, 246, 0.8);
      box-shadow: 0 20px 40px -15px rgba(37, 99, 235, 0.35);
    }
    .module-restaurant:hover {
      border-color: rgba(249, 115, 22, 0.75);
      box-shadow: 0 20px 40px -15px rgba(234, 88, 12, 0.35);
    }
    .badge-restaurant-card {
      background: rgba(249, 115, 22, 0.15);
      border-color: rgba(249, 115, 22, 0.4);
      color: #fb923c;
    }
    .icon-restaurant-card {
      background: linear-gradient(135deg, rgba(234, 88, 12, 0.25), rgba(245, 158, 11, 0.45));
      border: 1px solid rgba(249, 115, 22, 0.5);
      color: #fb923c;
    }
    .btn-restaurant-launch {
      background: linear-gradient(135deg, #ea580c 0%, #f59e0b 100%);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(234, 88, 12, 0.35);
      transition: all 0.2s ease;
    }
    .btn-restaurant-launch:hover {
      box-shadow: 0 6px 20px rgba(234, 88, 12, 0.55);
      transform: translateY(-1px);
    }
    .module-busy:hover {
      border-color: rgba(20, 184, 166, 0.75);
      box-shadow: 0 20px 40px -15px rgba(15, 118, 110, 0.35);
    }
    .badge-busy-card {
      background: rgba(20, 184, 166, 0.15);
      border-color: rgba(20, 184, 166, 0.4);
      color: #2dd4bf;
    }
    .icon-busy-card {
      background: linear-gradient(135deg, rgba(15, 118, 110, 0.25), rgba(20, 184, 166, 0.45));
      border: 1px solid rgba(20, 184, 166, 0.5);
      color: #2dd4bf;
    }
    .btn-busy-launch {
      background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(15, 118, 110, 0.35);
      transition: all 0.2s ease;
    }
    .module-bizflow:hover {
      border-color: rgba(99, 102, 241, 0.6);
      box-shadow: 0 20px 40px -15px rgba(99, 102, 241, 0.35);
    }
    .module-clothhub:hover {
      border-color: rgba(236, 72, 153, 0.6);
      box-shadow: 0 20px 40px -15px rgba(236, 72, 153, 0.35);
    }
    .card-badge {
      position: absolute;
      top: 1.5rem;
      right: 1.5rem;
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      padding: 0.25rem 0.65rem;
      border-radius: 6px;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.35);
      color: #a5b4fc;
    }
    .badge-retail {
      background: rgba(236, 72, 153, 0.15);
      border-color: rgba(236, 72, 153, 0.35);
      color: #f472b6;
    }
    .badge-shop-card {
      background: rgba(16, 185, 129, 0.15);
      border-color: rgba(16, 185, 129, 0.4);
      color: #34d399;
    }
    .card-icon-wrap {
      width: 60px;
      height: 60px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 1.25rem;
    }
    .icon-shop-card {
      background: linear-gradient(135deg, rgba(37, 99, 235, 0.25), rgba(14, 165, 233, 0.45));
      border: 1px solid rgba(59, 130, 246, 0.5);
      color: #60a5fa;
    }
    .icon-bizflow {
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(79, 70, 229, 0.4));
      border: 1px solid rgba(99, 102, 241, 0.4);
      color: #818cf8;
    }
    .icon-clothhub {
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.2), rgba(168, 85, 247, 0.4));
      border: 1px solid rgba(236, 72, 153, 0.4);
      color: #f472b6;
    }
    .card-title {
      font-size: 1.5rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 0.5rem;
    }
    .card-desc {
      font-size: 0.85rem;
      color: var(--text-secondary);
      line-height: 1.55;
      margin: 0 0 1.5rem;
      min-height: 48px;
    }
    .feature-bullets {
      list-style: none;
      padding: 0;
      margin: 0 0 1.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      font-size: 0.825rem;
      color: var(--text-secondary);
    }
    .check-icon {
      font-weight: 700;
      color: #34d399;
      margin-right: 0.4rem;
    }
    .text-fuchsia {
      color: #f472b6 !important;
    }
    .card-action {
      margin-top: auto;
    }
    .launch-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.8rem;
      font-size: 0.9rem;
      font-weight: 600;
    }
    .btn-shop-launch {
      background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);
      transition: all 0.2s ease;
    }
    .btn-shop-launch:hover {
      box-shadow: 0 6px 20px rgba(37, 99, 235, 0.55);
      transform: translateY(-1px);
    }
    .btn-clothhub {
      background: linear-gradient(135deg, #ec4899 0%, #a855f7 100%);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(236, 72, 153, 0.35);
      transition: all 0.2s ease;
    }
    .btn-clothhub:hover {
      box-shadow: 0 6px 20px rgba(236, 72, 153, 0.55);
      transform: translateY(-1px);
    }
    .arrow-right {
      transition: transform 0.2s ease;
    }
    .module-card:hover .arrow-right {
      transform: translateX(4px);
    }
    .entry-footer {
      text-align: center;
      font-size: 0.75rem;
      color: var(--text-muted);
      padding-top: 1rem;
      position: relative;
      z-index: 10;
    }
  `]
})
export class ModuleSelectionComponent {
  private moduleContext = inject(ModuleContextService);
  private authService = inject(AuthService);
  private router = inject(Router);

  userName(): string {
    const user = this.authService.currentUser();
    return user ? user.fullName : 'Manohar Singh';
  }

  userInitials(): string {
    const user = this.authService.currentUser();
    if (user && user.firstName) {
      return (user.firstName[0] + (user.lastName ? user.lastName[0] : '')).toUpperCase();
    }
    return 'MS';
  }

  openSimpleShop(): void {
    this.moduleContext.setModule('shop', true);
  }

  openRestaurant(): void {
    this.moduleContext.setModule('restaurant', true);
  }

  openBusy(): void {
    this.moduleContext.setModule('busy', true);
  }

  openBizFlow(): void {
    this.moduleContext.setModule('bizflow', true);
  }

  openClothHub(): void {
    this.moduleContext.setModule('clothhub', true);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
