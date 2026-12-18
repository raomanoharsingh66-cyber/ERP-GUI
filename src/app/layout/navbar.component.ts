import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { ApiService } from '../core/services/api.service';
import { AiSupportService } from '../core/services/ai-support.service';
import { ModuleContextService } from '../core/services/module-context.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <header class="navbar-header glass-panel" [class.navbar-shop]="moduleContext.isShop() || moduleContext.isRestaurant() || moduleContext.isBusy()">
      <!-- Search Input -->
      <div class="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input type="text" [placeholder]="(moduleContext.isShop() || moduleContext.isRestaurant() || moduleContext.isBusy()) ? 'Search ledgers, vouchers, items...' : 'Search orders, invoices, products, customers... (Ctrl + K)'" class="search-input" />
      </div>

      <!-- Right Actions -->
      <div class="navbar-actions">
        <!-- Module Mode Switcher Pill -->
        <div class="active-module-pill"
             [class.clothhub-mode]="moduleContext.isClothHub()"
             [class.shop-mode]="moduleContext.isShop() || moduleContext.isRestaurant() || moduleContext.isBusy()"
             (click)="moduleContext.toggleModule()"
             title="Click to switch mode (Simple Shop / Restaurant / BUSY Accounting / BizFlow ERP / Cloth Hub)">
          <span class="module-mode-dot"></span>
          <span class="module-mode-text">
            {{ moduleContext.isShop() ? 'Simple Shop' : (moduleContext.isRestaurant() ? 'Restaurant' : (moduleContext.isBusy() ? 'BUSY Accounting' : (moduleContext.isClothHub() ? 'Cloth Hub Retail' : 'BizFlow ERP'))) }}
          </span>
          <span class="module-switch-hint">⇄ Switch</span>
        </div>

        <a routerLink="/modules" class="icon-btn" title="Choose Workspace Module">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
          </svg>
        </a>

        @if (!moduleContext.isShop() && !moduleContext.isRestaurant() && !moduleContext.isBusy()) {
          <!-- Ask AI Header Trigger -->
          <button class="ai-header-btn" (click)="aiSupport.openDrawer()" title="Ask BizFlow AI Support & Troubleshooting">
            <span class="ai-icon">✨</span>
            <span>Ask BizFlow AI</span>
          </button>

          <!-- API Heartbeat indicator -->
          <div class="api-status-pill" [class.connected]="isApiConnected()">
            <span class="status-dot"></span>
            <span class="status-label">{{ isApiConnected() ? 'API Live (net9.0)' : 'Connecting...' }}</span>
          </div>

          <!-- Business Currency Indicator -->
          <div class="currency-badge">
            <span>Currency: <strong>INR (₹)</strong></span>
          </div>
        }

        <!-- Notifications -->
        <button class="icon-btn" title="Notifications">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span class="badge-dot"></span>
        </button>

        <!-- User Profile Pill -->
        <div class="user-pill">
          <div class="user-avatar">
            {{ userInitials() }}
          </div>
          <div class="user-details">
            <span class="user-name">{{ userName() }}</span>
            <span class="user-email">{{ userEmail() }}</span>
          </div>
          <button (click)="logout()" class="logout-btn" title="Logout">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .navbar-header {
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 1.5rem;
      border-radius: 0;
      border-top: none;
      border-left: none;
      border-right: none;
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .search-box {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: var(--bg-surface-elevated);
      padding: 0.5rem 0.875rem;
      border-radius: 8px;
      border: 1px solid var(--border-subtle);
      width: 400px;
    }
    .search-icon {
      width: 18px;
      height: 18px;
      color: var(--text-muted);
    }
    .search-input {
      background: transparent;
      border: none;
      outline: none;
      color: var(--text-primary);
      font-size: 0.825rem;
      width: 100%;
    }
    .search-input::placeholder {
      color: var(--text-muted);
    }
    .navbar-actions {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .api-status-pill {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.35rem 0.75rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      background: rgba(244, 63, 94, 0.1);
      color: #fb7185;
      border: 1px solid rgba(244, 63, 94, 0.3);
    }
    .api-status-pill.connected {
      background: rgba(16, 185, 129, 0.1);
      color: #34d399;
      border-color: rgba(16, 185, 129, 0.3);
    }
    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }
    .currency-badge {
      font-size: 0.75rem;
      padding: 0.35rem 0.65rem;
      border-radius: 6px;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
    }
    .currency-badge strong {
      color: #f59e0b;
    }
    .icon-btn {
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      position: relative;
      transition: all var(--transition-fast);
    }
    .icon-btn:hover {
      color: var(--text-primary);
      border-color: var(--primary);
    }
    .badge-dot {
      position: absolute;
      top: 6px;
      right: 6px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent-rose);
      border: 2px solid var(--bg-surface-elevated);
    }
    .user-pill {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.25rem 0.5rem 0.25rem 0.25rem;
      background: var(--bg-surface-elevated);
      border-radius: 9999px;
      border: 1px solid var(--border-subtle);
    }
    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--primary-gradient);
      color: #fff;
      font-weight: 700;
      font-size: 0.75rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .user-details {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }
    .user-name {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    .user-email {
      font-size: 0.65rem;
      color: var(--text-muted);
    }
    .logout-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0.25rem;
      display: flex;
      align-items: center;
      transition: color var(--transition-fast);
    }
    .logout-btn:hover {
      color: var(--accent-rose);
    }
    .ai-header-btn {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.35rem 0.85rem;
      border-radius: 9999px;
      font-size: 0.775rem;
      font-weight: 600;
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.2));
      border: 1px solid rgba(168, 85, 247, 0.45);
      color: #c084fc;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(168, 85, 247, 0.15);
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .ai-header-btn:hover {
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.35), rgba(168, 85, 247, 0.4));
      border-color: rgba(168, 85, 247, 0.8);
      color: #ffffff;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(168, 85, 247, 0.3);
    }
    .active-module-pill {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.35rem 0.85rem;
      border-radius: 9999px;
      font-size: 0.775rem;
      font-weight: 700;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.4);
      color: #a5b4fc;
      cursor: pointer;
      user-select: none;
      transition: all 0.2s ease;
    }
    .active-module-pill:hover {
      background: rgba(99, 102, 241, 0.3);
      border-color: rgba(99, 102, 241, 0.7);
      color: #ffffff;
      transform: translateY(-1px);
    }
    .active-module-pill.clothhub-mode {
      background: rgba(236, 72, 153, 0.15);
      border-color: rgba(236, 72, 153, 0.45);
      color: #f472b6;
    }
    .active-module-pill.clothhub-mode:hover {
      background: rgba(236, 72, 153, 0.3);
      border-color: rgba(236, 72, 153, 0.8);
      color: #ffffff;
    }
    .module-mode-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #818cf8;
    }
    .clothhub-mode .module-mode-dot {
      background: #ec4899;
    }
    .active-module-pill.shop-mode {
      background: #eff6ff;
      border-color: #bfdbfe;
      color: #1d4ed8;
    }
    .active-module-pill.shop-mode:hover {
      background: #dbeafe;
      color: #1e40af;
    }
    .shop-mode .module-mode-dot {
      background: #2563eb;
    }
    .navbar-shop {
      background: #ffffff !important;
      border-bottom: 1px solid #e2e8f0 !important;
    }
    .navbar-shop .search-box {
      background: #f8fafc;
      border-color: #e2e8f0;
    }
    .navbar-shop .search-input {
      color: #0f172a;
    }
    .navbar-shop .icon-btn,
    .navbar-shop .user-pill {
      background: #f8fafc;
      border-color: #e2e8f0;
      color: #475569;
    }
    .navbar-shop .user-name {
      color: #0f172a;
    }
    .module-switch-hint {
      font-size: 0.65rem;
      opacity: 0.75;
      margin-left: 0.15rem;
    }
    .ai-icon {
      font-size: 0.9rem;
    }
    .w-4 { width: 1rem; }
    .h-4 { height: 1rem; }
    .w-5 { width: 1.25rem; }
    .h-5 { height: 1.25rem; }
  `]
})
export class NavbarComponent implements OnInit {
  private authService = inject(AuthService);
  private apiService = inject(ApiService);
  aiSupport = inject(AiSupportService);
  moduleContext = inject(ModuleContextService);

  isApiConnected = signal<boolean>(false);

  userInitials = signal<string>('MS');
  userName = signal<string>('Manohar Singh');
  userEmail = signal<string>('admin@bizflow.local');

  ngOnInit(): void {
    this.checkHealth();
  }

  checkHealth(): void {
    this.apiService.get('system/health').subscribe({
      next: (res) => {
        if (res.success) {
          this.isApiConnected.set(true);
        }
      },
      error: () => {
        // Fallback demo indicator
        this.isApiConnected.set(false);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
