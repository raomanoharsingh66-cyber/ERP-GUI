import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ModuleContextService } from '../core/services/module-context.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  badge?: string;
  badgeClass?: string;
}

interface NavCategory {
  category: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside class="sidebar-container" [class.sidebar-clothhub]="moduleContext.isClothHub()" [class.sidebar-shop]="moduleContext.isShop() || moduleContext.isRestaurant() || moduleContext.isBusy()">
      <!-- Brand Header -->
      <div class="brand-header">
        @if (moduleContext.isBusy()) {
          <div class="brand-icon icon-busy">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-title text-shop">BUSY Books</span>
            <span class="brand-badge badge-busy">GST &amp; ACC</span>
          </div>
        } @else if (moduleContext.isRestaurant()) {
          <div class="brand-icon icon-restaurant">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 3v7a3 3 0 003 3v8m4-18v18m5-18v7a3 3 0 01-3 3v8m6-18v18" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-title text-shop">Restaurant</span>
            <span class="brand-badge badge-restaurant">DINE &amp; KOT</span>
          </div>
        } @else if (moduleContext.isShop()) {
          <div class="brand-icon icon-shop">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 9l1-5h16l1 5M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M9 20v-6h6v6" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-title text-shop">Simple Shop</span>
            <span class="brand-badge badge-shop">EASY MODE</span>
          </div>
        } @else if (moduleContext.isClothHub()) {
          <div class="brand-icon icon-clothhub">
            <!-- Garment hanger icon -->
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4a3 3 0 00-3 3c0 .8.3 1.5.8 2.1L3 17a1 1 0 00.8 1.6h16.4a1 1 0 00.8-1.6l-6.8-7.9c.5-.6.8-1.3.8-2.1a3 3 0 00-3-3z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 11v7" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-title text-clothhub">Cloth Hub</span>
            <span class="brand-badge badge-clothhub">RETAIL</span>
          </div>
        } @else {
          <div class="brand-icon icon-bizflow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-title">BizFlow</span>
            <span class="brand-badge">ERP</span>
          </div>
        }
      </div>

      <!-- Quick Module Switcher Strip -->
      <div class="module-switcher-strip">
        @if (moduleContext.isBusy()) {
          <button (click)="moduleContext.setModule('shop')" class="btn-switch-module btn-switch-shop-to-erp" title="Switch to Simple Shop">
            <span>Simple Shop</span>
            <span class="switch-icon">&rarr;</span>
          </button>
        } @else if (moduleContext.isRestaurant()) {
          <button (click)="moduleContext.setModule('shop')" class="btn-switch-module btn-switch-shop-to-erp" title="Switch to Simple Shop">
            <span>Simple Shop</span>
            <span class="switch-icon">&rarr;</span>
          </button>
        } @else if (moduleContext.isShop()) {
          <button (click)="moduleContext.setModule('restaurant')" class="btn-switch-module btn-switch-shop-to-erp" title="Switch to Restaurant Module">
            <span>Restaurant Mode</span>
            <span class="switch-icon">&rarr;</span>
          </button>
        } @else if (moduleContext.isClothHub()) {
          <button (click)="moduleContext.setModule('shop')" class="btn-switch-module" title="Switch to Simple Shop Mode">
            <span class="switch-icon">&larr;</span>
            <span>Simple Shop Mode</span>
          </button>
        } @else {
          <button (click)="moduleContext.setModule('shop')" class="btn-switch-module btn-switch-shop" title="Switch to Simple Small Shop UI">
            <span>Simple Shop Mode</span>
            <span class="switch-icon">&rarr;</span>
          </button>
        }
      </div>

      <!-- Navigation Links -->
      <nav class="nav-section">
        @if (moduleContext.isBusy()) {
          <!-- BUSY ACCOUNTING NAVIGATION -->
          <div class="nav-category">BUSY ACCOUNTING</div>
          <ul class="nav-list">
            @for (item of busyNavItems; track item.route) {
              <li>
                <a [routerLink]="item.route" routerLinkActive="active" class="nav-link nav-link-shop">
                  <span class="nav-icon" [innerHTML]="item.icon"></span>
                  <span class="nav-label">{{ item.label }}</span>
                  @if (item.badge) {
                    <span class="badge ml-auto" [class]="item.badgeClass || 'badge-shop-item'">{{ item.badge }}</span>
                  }
                </a>
              </li>
            }
          </ul>
        } @else if (moduleContext.isRestaurant()) {
          <!-- RESTAURANT NAVIGATION -->
          <div class="nav-category">RESTAURANT MENU</div>
          <ul class="nav-list">
            @for (item of restaurantNavItems; track item.route) {
              <li>
                <a [routerLink]="item.route" routerLinkActive="active" class="nav-link nav-link-shop">
                  <span class="nav-icon" [innerHTML]="item.icon"></span>
                  <span class="nav-label">{{ item.label }}</span>
                  @if (item.badge) {
                    <span class="badge ml-auto" [class]="item.badgeClass || 'badge-shop-item'">{{ item.badge }}</span>
                  }
                </a>
              </li>
            }
          </ul>
        } @else if (moduleContext.isShop()) {
          <!-- SIMPLE SHOP NAVIGATION (Clean & Easy for Small Shop Users) -->
          <div class="nav-category">SHOP MENU</div>
          <ul class="nav-list">
            @for (item of shopNavItems; track item.route) {
              <li>
                <a [routerLink]="item.route" routerLinkActive="active" class="nav-link nav-link-shop">
                  <span class="nav-icon" [innerHTML]="item.icon"></span>
                  <span class="nav-label">{{ item.label }}</span>
                  @if (item.badge) {
                    <span class="badge ml-auto" [class]="item.badgeClass || 'badge-shop-item'">{{ item.badge }}</span>
                  }
                </a>
              </li>
            }
          </ul>
        } @else if (moduleContext.isClothHub()) {
          <!-- CLOTH HUB DEDICATED NAVIGATION -->
          @for (cat of clothHubNavCategories; track cat.category) {
            <div class="nav-category">{{ cat.category }}</div>
            <ul class="nav-list">
              @for (item of cat.items; track item.route) {
                <li>
                  <a [routerLink]="item.route" routerLinkActive="active" class="nav-link nav-link-cloth">
                    <span class="nav-icon" [innerHTML]="item.icon"></span>
                    <span class="nav-label">{{ item.label }}</span>
                    @if (item.badge) {
                      <span class="badge ml-auto" [class]="item.badgeClass || 'badge-fuchsia'">{{ item.badge }}</span>
                    }
                  </a>
                </li>
              }
            </ul>
          }
        } @else {
          <!-- BIZFLOW ERP EXISTING NAVIGATION -->
          <div class="nav-category">MAIN MODULES</div>
          <ul class="nav-list">
            @for (item of mainNavItems; track item.route) {
              <li>
                <a [routerLink]="item.route" routerLinkActive="active" class="nav-link">
                  <span class="nav-icon" [innerHTML]="item.icon"></span>
                  <span class="nav-label">{{ item.label }}</span>
                  @if (item.badge) {
                    <span class="badge badge-indigo ml-auto">{{ item.badge }}</span>
                  }
                </a>
              </li>
            }
          </ul>

          <div class="nav-category">AI ASSISTANT</div>
          <ul class="nav-list">
            @for (item of aiNavItems; track item.route) {
              <li>
                <a [routerLink]="item.route" routerLinkActive="active" class="nav-link nav-link-ai">
                  <span class="nav-icon" [innerHTML]="item.icon"></span>
                  <span class="nav-label">{{ item.label }}</span>
                  @if (item.badge) {
                    <span class="badge badge-ai ml-auto">{{ item.badge }}</span>
                  }
                </a>
              </li>
            }
          </ul>

          <div class="nav-category">OPERATIONS</div>
          <ul class="nav-list">
            @for (item of operationNavItems; track item.route) {
              <li>
                <a [routerLink]="item.route" routerLinkActive="active" class="nav-link">
                  <span class="nav-icon" [innerHTML]="item.icon"></span>
                  <span class="nav-label">{{ item.label }}</span>
                </a>
              </li>
            }
          </ul>
        }
      </nav>

      <!-- Sidebar Footer -->
      <div class="sidebar-footer">
        <a routerLink="/modules" class="modules-hub-link" title="Open Module Selector">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
          </svg>
          <span>All Modules Hub</span>
        </a>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar-container {
      width: 260px;
      height: 100vh;
      background: var(--bg-surface);
      border-right: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      user-select: none;
      transition: all 0.3s ease;
    }
    .sidebar-clothhub {
      background: #0d111c;
      border-right: 1px solid rgba(236, 72, 153, 0.2);
    }
    .brand-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--border-subtle);
    }
    .brand-icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
    }
    .icon-bizflow {
      background: var(--primary-gradient);
    }
    .icon-clothhub {
      background: linear-gradient(135deg, #ec4899 0%, #a855f7 100%);
      box-shadow: 0 4px 12px rgba(236, 72, 153, 0.35);
    }
    .brand-text {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .brand-title {
      font-size: 1.125rem;
      font-weight: 700;
      color: var(--text-primary);
    }
    .text-clothhub {
      color: #f472b6;
    }
    .brand-badge {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      background: rgba(99, 102, 241, 0.15);
      color: #818cf8;
      border: 1px solid rgba(99, 102, 241, 0.3);
    }
    .badge-clothhub {
      background: rgba(236, 72, 153, 0.15);
      color: #f472b6;
      border: 1px solid rgba(236, 72, 153, 0.35);
    }
    .module-switcher-strip {
      padding: 0.5rem 0.85rem;
      border-bottom: 1px solid var(--border-subtle);
      background: rgba(0, 0, 0, 0.15);
    }
    .btn-switch-module {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.45rem 0.75rem;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      background: rgba(99, 102, 241, 0.1);
      border: 1px solid rgba(99, 102, 241, 0.3);
      color: #a5b4fc;
      transition: all 0.2s ease;
    }
    .btn-switch-module:hover {
      background: rgba(99, 102, 241, 0.25);
      color: #ffffff;
      border-color: rgba(99, 102, 241, 0.6);
    }
    .btn-switch-cloth {
      background: rgba(236, 72, 153, 0.1);
      border-color: rgba(236, 72, 153, 0.35);
      color: #f472b6;
    }
    .btn-switch-cloth:hover {
      background: rgba(236, 72, 153, 0.25);
      color: #ffffff;
      border-color: rgba(236, 72, 153, 0.65);
    }
    .nav-section {
      flex: 1;
      overflow-y: auto;
      padding: 1rem 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .nav-category {
      font-size: 0.65rem;
      font-weight: 700;
      color: var(--text-muted);
      letter-spacing: 0.05em;
      padding: 0 0.75rem 0.25rem 0.75rem;
    }
    .nav-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .nav-link {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 0.825rem;
      font-weight: 500;
      transition: all 0.15s ease;
    }
    .nav-link:hover {
      background: var(--bg-surface-elevated);
      color: var(--text-primary);
    }
    .nav-link.active {
      background: rgba(99, 102, 241, 0.15);
      color: #818cf8;
      font-weight: 600;
    }
    .nav-link-cloth.active {
      background: rgba(236, 72, 153, 0.18);
      color: #f472b6;
      border-left: 3px solid #ec4899;
    }
    .nav-icon {
      width: 18px;
      height: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: currentColor;
    }
    .nav-label {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .badge {
      font-size: 0.65rem;
      font-weight: 600;
      padding: 0.1rem 0.4rem;
      border-radius: 9999px;
    }
    .badge-fuchsia {
      background: rgba(236, 72, 153, 0.2);
      color: #f472b6;
      border: 1px solid rgba(236, 72, 153, 0.4);
    }
    .badge-amber {
      background: rgba(245, 158, 11, 0.2);
      color: #fbbf24;
    }
    .badge-indigo {
      background: rgba(99, 102, 241, 0.15);
      color: #818cf8;
    }
    .badge-ai {
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2));
      color: #c084fc;
      border: 1px solid rgba(168, 85, 247, 0.4);
    }
    .sidebar-footer {
      padding: 0.85rem;
      border-top: 1px solid var(--border-subtle);
    }
    .modules-hub-link {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0.75rem;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      font-size: 0.775rem;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .modules-hub-link:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }
    .ml-auto { margin-left: auto; }

    /* Simple Shop Light Sidebar */
    .sidebar-shop {
      background: #ffffff;
      border-right: 1px solid #e2e8f0;
    }
    .sidebar-shop .brand-header {
      border-bottom: 1px solid #f1f5f9;
    }
    .icon-shop {
      background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
    }
    .icon-restaurant {
      background: linear-gradient(135deg, #ea580c 0%, #f59e0b 100%);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(234, 88, 12, 0.25);
    }
    .icon-busy {
      background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(15, 118, 110, 0.25);
    }
    .badge-busy {
      background: #ccfbf1;
      color: #0f766e;
      border: 1px solid #99f6e4;
    }
    .badge-restaurant {
      background: #ffedd5;
      color: #c2410c;
      border: 1px solid #fed7aa;
    }
    .text-shop {
      color: #0f172a !important;
    }
    .badge-shop {
      background: #dbeafe;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
    }
    .btn-switch-shop {
      background: rgba(37, 99, 235, 0.12);
      color: #60a5fa;
      border-color: rgba(37, 99, 235, 0.3);
    }
    .btn-switch-shop-to-erp {
      background: #f8fafc;
      color: #475569;
      border: 1px solid #e2e8f0;
    }
    .btn-switch-shop-to-erp:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    .sidebar-shop .nav-category {
      color: #64748b;
    }
    .nav-link-shop {
      color: #334155 !important;
      font-size: 0.925rem !important;
      padding: 0.75rem 0.9rem !important;
      border-radius: 10px !important;
    }
    .nav-link-shop:hover {
      background: #f1f5f9 !important;
      color: #0f172a !important;
    }
    .nav-link-shop.active {
      background: #eff6ff !important;
      color: #1d4ed8 !important;
      font-weight: 600 !important;
      border: 1px solid #bfdbfe;
    }
    .badge-shop-item {
      background: #dcfce7;
      color: #15803d;
      font-size: 0.7rem;
      padding: 2px 7px;
      border-radius: 999px;
      font-weight: 600;
    }
    .sidebar-shop .sidebar-footer {
      border-top: 1px solid #f1f5f9;
    }
    .sidebar-shop .modules-hub-link {
      background: #f8fafc;
      color: #475569;
      border: 1px solid #e2e8f0;
    }
    .sidebar-shop .modules-hub-link:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
  `]
})
export class SidebarComponent {
  moduleContext = inject(ModuleContextService);

  busyNavItems: NavItem[] = [
    {
      label: 'Accounting Dashboard',
      route: '/busy/dashboard',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>`
    },
    {
      label: 'Masters (Ledgers & Items)',
      route: '/busy/masters',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>`
    },
    {
      label: 'Vouchers (14 Types)',
      route: '/busy/vouchers',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`,
      badge: 'GST',
      badgeClass: 'badge-shop-item'
    },
    {
      label: 'Reports & Final Accounts',
      route: '/busy/reports',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
    }
  ];

  restaurantNavItems: NavItem[] = [
    {
      label: 'Tables & Orders',
      route: '/restaurant/tables',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>`
    },
    {
      label: 'POS & KOT Billing',
      route: '/restaurant/pos',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>`,
      badge: 'KOT',
      badgeClass: 'badge-shop-item'
    },
    {
      label: 'Kitchen Screen',
      route: '/restaurant/kitchen',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`
    },
    {
      label: 'Menu Master',
      route: '/restaurant/menu',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>`
    },
    {
      label: 'Restaurant Reports',
      route: '/restaurant/reports',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
    },
    {
      label: 'Bill Maker',
      route: '/restaurant/bill-maker',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`
    }
  ];

  shopNavItems: NavItem[] = [
    {
      label: 'Home',
      route: '/shop/dashboard',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>`
    },
    {
      label: 'Sales / Billing',
      route: '/shop/sales',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg>`,
      badge: 'Bill',
      badgeClass: 'badge-shop-item'
    },
    {
      label: 'Purchase Entry',
      route: '/shop/purchase',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>`
    },
    {
      label: 'Stock Add / Check',
      route: '/shop/stock',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>`
    },
    {
      label: 'All Masters',
      route: '/shop/masters',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>`
    },
    {
      label: 'Simple Reports',
      route: '/shop/reports',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
    },
    {
      label: 'Offers',
      route: '/shop/offers',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>`
    },
    {
      label: 'Return / Exchange',
      route: '/shop/returns',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>`
    }
  ];

  // CLOTH HUB DEDICATED NAVIGATION (Matching Section 3 of prompt)
  clothHubNavCategories: NavCategory[] = [
    {
      category: 'RETAIL CORE',
      items: [
        {
          label: 'Cloth Hub Dashboard',
          route: '/cloth-hub/dashboard',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>`,
          badge: 'Live'
        }
      ]
    },
    {
      category: 'PRODUCTS & MASTERS',
      items: [
        {
          label: 'Product Master',
          route: '/cloth-hub/masters/products',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>`
        },
        {
          label: 'Brand Master',
          route: '/cloth-hub/masters/brands',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>`
        },
        {
          label: 'Categories & Sub',
          route: '/cloth-hub/masters/categories',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>`
        },
        {
          label: 'Size Master',
          route: '/cloth-hub/masters/sizes',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>`
        },
        {
          label: 'Colour Master',
          route: '/cloth-hub/masters/colours',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M7 21a4 4 0 01-4-4 4 4 0 014-4 4 4 0 014 4 4 4 0 01-4 4zm0 0l1.5-1.5M19 21a4 4 0 01-4-4 4 4 0 014-4 4 4 0 014 4 4 4 0 01-4 4zm0 0l-1.5-1.5M12 3a4 4 0 014 4 4 4 0 01-4 4 4 4 0 01-4-4 4 4 0 014-4z" /></svg>`
        },
        {
          label: 'Design & Style Master',
          route: '/cloth-hub/masters/designs',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>`
        },
        {
          label: 'Barcode Management',
          route: '/cloth-hub/masters/barcodes',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>`
        }
      ]
    },
    {
      category: 'INVENTORY / STOCK',
      items: [
        {
          label: 'Current Stock',
          route: '/cloth-hub/inventory/stock',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>`
        },
        {
          label: 'Stock by Size',
          route: '/cloth-hub/inventory/by-size',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>`,
          badge: 'Matrix'
        },
        {
          label: 'Stock by Colour',
          route: '/cloth-hub/inventory/by-colour',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M7 21a4 4 0 01-4-4 4 4 0 014-4 4 4 0 014 4 4 4 0 01-4 4z" /></svg>`
        },
        {
          label: 'Box / Pack Stock',
          route: '/cloth-hub/inventory/box-pack',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>`,
          badge: 'Pack'
        },
        {
          label: 'Stock Adjustment',
          route: '/cloth-hub/inventory/adjustments',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>`
        }
      ]
    },
    {
      category: 'PURCHASE',
      items: [
        {
          label: 'Suppliers Master',
          route: '/cloth-hub/purchase/suppliers',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>`
        },
        {
          label: 'Purchase Entry',
          route: '/cloth-hub/purchase/entry',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`
        },
        {
          label: 'Purchase Returns',
          route: '/cloth-hub/purchase/returns',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>`
        }
      ]
    },
    {
      category: 'RETAIL SALES & POS',
      items: [
        {
          label: 'POS / Quick Billing',
          route: '/cloth-hub/sales/pos',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>`,
          badge: 'F2 ⚡',
          badgeClass: 'badge-fuchsia'
        },
        {
          label: 'Sales Invoices',
          route: '/cloth-hub/sales/invoices',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`
        },
        {
          label: 'Returns & Exchange',
          route: '/cloth-hub/sales/returns',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>`,
          badge: 'Exchange',
          badgeClass: 'badge-amber'
        }
      ]
    },
    {
      category: 'CUSTOMERS & EXPENSES',
      items: [
        {
          label: 'Customers Master',
          route: '/cloth-hub/customers',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>`
        },
        {
          label: 'Store Expenses',
          route: '/cloth-hub/expenses',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`
        }
      ]
    },
    {
      category: 'REPORTS & SETTINGS',
      items: [
        {
          label: 'Sales & Profit Reports',
          route: '/cloth-hub/reports/sales',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
        },
        {
          label: 'Shop Settings',
          route: '/cloth-hub/settings',
          icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>`
        }
      ]
    }
  ];

  // BIZFLOW ERP EXISTING NAVIGATION ITEMS
  mainNavItems: NavItem[] = [
    {
      label: 'Dashboard',
      route: '/dashboard',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>`,
      badge: 'Live'
    },
    {
      label: 'Inventory & Stock',
      route: '/inventory',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>`
    },
    {
      label: 'Sales & Invoices',
      route: '/sales',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
    },
    {
      label: 'Customers',
      route: '/sales/customers',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>`
    },
    {
      label: 'Purchase Orders',
      route: '/purchases/orders',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>`
    },
    {
      label: 'Vendor Bills & AP',
      route: '/purchases/bills',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`
    },
    {
      label: 'Suppliers',
      route: '/purchases/suppliers',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>`
    }
  ];

  aiNavItems: NavItem[] = [
    {
      label: 'Smart Purchase Assistant',
      route: '/ai-assistant/smart-purchase',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>`,
      badge: 'AI ✨'
    }
  ];

  operationNavItems: NavItem[] = [
    {
      label: 'Chart of Accounts',
      route: '/accounts/chart',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>`
    },
    {
      label: 'Journal Vouchers',
      route: '/accounts/journals',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`
    },
    {
      label: 'Financial Reports',
      route: '/accounts/reports',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>`
    },
    {
      label: 'Staff & Users',
      route: '/settings/users',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>`
    },
    {
      label: 'Roles & Security',
      route: '/settings/roles',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>`
    },
    {
      label: 'Business Profile',
      route: '/settings/business',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>`
    },
    {
      label: 'Audit Trail',
      route: '/settings/audit-logs',
      icon: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`
    }
  ];
}
