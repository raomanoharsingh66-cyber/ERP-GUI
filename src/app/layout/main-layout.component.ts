import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { NavbarComponent } from './navbar.component';
import { NotificationService } from '../core/services/notification.service';
import { AiSupportService } from '../core/services/ai-support.service';
import { ModuleContextService } from '../core/services/module-context.service';
import { AiSupportDrawerComponent } from '../features/ai-support/ai-support-drawer.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, SidebarComponent, NavbarComponent, AiSupportDrawerComponent],
  template: `
    <div class="layout-container" [class.theme-shop]="moduleContext.isShop() || moduleContext.isRestaurant() || moduleContext.isBusy()">
      <app-sidebar></app-sidebar>
      <div class="layout-main">
        <app-navbar></app-navbar>
        <main class="layout-content">
          <router-outlet></router-outlet>
        </main>
      </div>

      <!-- AI Guided Support & Troubleshooting Drawer -->
      <app-ai-support-drawer></app-ai-support-drawer>

      <!-- Global Floating AI Help Trigger Button (hidden in Simple Shop mode to keep UI clean) -->
      @if (!moduleContext.isShop() && !moduleContext.isRestaurant() && !moduleContext.isBusy()) {
        <button class="floating-ai-trigger pulse-ai" (click)="aiSupport.openDrawer()" title="Ask BizFlow AI: Guided Support & Troubleshooting">
          <span class="ai-sparkle-icon">✨</span>
          <span class="ai-trigger-label">Ask BizFlow AI</span>
        </button>
      }

      <!-- Toast Container -->
      <div class="toast-container">
        @for (toast of notificationService.toasts(); track toast.id) {
          <div class="toast-item animate-fade-in" [class]="'toast-' + toast.type">
            <div class="toast-body">
              <strong class="toast-title">{{ toast.title }}</strong>
              <p class="toast-message">{{ toast.message }}</p>
              @if (toast.type === 'error') {
                <button (click)="aiSupport.openDrawer(undefined, { message: toast.message })" class="toast-ai-action">
                  Explain with AI ✨
                </button>
              }
            </div>
            <button (click)="notificationService.remove(toast.id)" class="toast-close">&times;</button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .layout-container {
      display: flex;
      height: 100vh;
      overflow: hidden;
      background: var(--bg-main);
    }
    .layout-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .layout-content {
      flex: 1;
      padding: 1.75rem 2rem;
      overflow-y: auto;
      background: radial-gradient(circle at top right, rgba(99, 102, 241, 0.05), transparent 40%);
    }
    .toast-container {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      z-index: 9999;
    }
    .toast-item {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      min-width: 320px;
      max-width: 420px;
      padding: 0.875rem 1rem;
      border-radius: 10px;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-lg);
    }
    .toast-success {
      border-left: 4px solid var(--accent-emerald);
    }
    .toast-error {
      border-left: 4px solid var(--accent-rose);
    }
    .toast-warning {
      border-left: 4px solid var(--accent-amber);
    }
    .toast-info {
      border-left: 4px solid var(--primary);
    }
    .toast-body {
      flex: 1;
    }
    .toast-title {
      display: block;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    .toast-message {
      font-size: 0.775rem;
      color: var(--text-secondary);
      margin-top: 0.15rem;
    }
    .toast-close {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 1.25rem;
      line-height: 1;
    }
    .toast-ai-action {
      margin-top: 0.5rem;
      padding: 0.25rem 0.65rem;
      font-size: 0.725rem;
      font-weight: 600;
      color: #818cf8;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.35);
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      transition: all 0.2s ease;
    }
    .toast-ai-action:hover {
      background: rgba(99, 102, 241, 0.3);
      color: #a5b4fc;
      transform: translateY(-1px);
    }
    .floating-ai-trigger {
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      z-index: 1000;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.75rem 1.25rem;
      border-radius: 9999px;
      background: linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      box-shadow: 0 10px 25px -5px rgba(99, 102, 241, 0.5), 0 8px 10px -6px rgba(168, 85, 247, 0.4);
      cursor: pointer;
      font-size: 0.875rem;
      font-weight: 600;
      letter-spacing: 0.01em;
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .floating-ai-trigger:hover {
      transform: translateY(-3px) scale(1.03);
      box-shadow: 0 15px 30px -5px rgba(99, 102, 241, 0.7), 0 10px 12px -5px rgba(168, 85, 247, 0.5);
    }
    .floating-ai-trigger:active {
      transform: translateY(0) scale(0.98);
    }
    .ai-sparkle-icon {
      font-size: 1.1rem;
      animation: sparkleRotate 3s infinite linear;
    }
    @keyframes sparkleRotate {
      0% { transform: rotate(0deg) scale(1); }
      50% { transform: rotate(180deg) scale(1.15); }
      100% { transform: rotate(360deg) scale(1); }
    }
    .pulse-ai {
      animation: pulseGlow 2.5s infinite;
    }
    @keyframes pulseGlow {
      0%, 100% {
        box-shadow: 0 10px 25px -5px rgba(99, 102, 241, 0.5), 0 0 0 0 rgba(99, 102, 241, 0.5);
      }
      50% {
        box-shadow: 0 14px 28px -5px rgba(168, 85, 247, 0.6), 0 0 0 8px rgba(168, 85, 247, 0);
      }
    }
    .ai-trigger-label {
      font-weight: 600;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
    }

    /* Simple Shop Clean Light Theme */
    .layout-container.theme-shop {
      --bg-main: #f1f5f9;
      --bg-surface: #ffffff;
      --bg-surface-elevated: #f8fafc;
      --bg-surface-glass: #ffffff;
      --border-subtle: #e2e8f0;
      --border-active: #2563eb;
      --primary: #2563eb;
      --primary-hover: #1d4ed8;
      --text-primary: #0f172a;
      --text-secondary: #475569;
      --text-muted: #64748b;
      --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
      --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.06);
      --shadow-lg: 0 10px 24px rgba(15, 23, 42, 0.08);
      background: #f1f5f9;
      color: #0f172a;
    }
    .layout-container.theme-shop .layout-content {
      background: #f1f5f9;
      padding: 1.5rem 1.75rem;
    }
  `]
})
export class MainLayoutComponent {
  notificationService = inject(NotificationService);
  aiSupport = inject(AiSupportService);
  moduleContext = inject(ModuleContextService);
}
