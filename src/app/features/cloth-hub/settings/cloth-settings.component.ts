import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';

interface ClothShopSettings {
  shopName: string;
  tagline: string;
  gstin: string;
  address: string;
  phone: string;
  receiptHeader: string;
  receiptFooter: string;
  defaultGstRate: number;
  printFormat: '80mm' | 'a4';
  enableSoundAlerts: boolean;
  allowCreditSaleByDefault: boolean;
}

@Component({
  selector: 'app-cloth-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="settings-page animate-fade-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <div class="brand-pill">
            <span class="pill-dot"></span>
            <span>CLOTH HUB &bull; CONFIGURATION & STORE PROFILE</span>
          </div>
          <h1 class="page-title mt-1">Shop Profile & POS Receipt Settings</h1>
          <p class="page-subtitle">Configure store identity, GST registration, 80mm thermal receipt policies, and counter defaults.</p>
        </div>

        <div class="header-actions">
          <button (click)="saveSettings()" class="btn btn-primary">
            <span>💾 Save Settings</span>
          </button>
        </div>
      </div>

      <div class="settings-grid">
        <!-- Card 1: Store Identity -->
        <div class="glass-card settings-card">
          <h3 class="card-title">🏬 Apparel Store Identity</h3>
          <p class="card-subtitle">Appears on customer tax invoices, thermal billing slips, and barcode hang tags.</p>

          <div class="form-group mt-3">
            <label class="form-label">Store Trade Name *</label>
            <input type="text" class="form-input" [(ngModel)]="settings.shopName" />
          </div>

          <div class="form-group mt-3">
            <label class="form-label">Business Tagline / Subtitle</label>
            <input type="text" class="form-input" [(ngModel)]="settings.tagline" />
          </div>

          <div class="form-row-2 mt-3">
            <div class="form-group">
              <label class="form-label">GSTIN / Tax ID</label>
              <input type="text" class="form-input font-mono" [(ngModel)]="settings.gstin" />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Phone</label>
              <input type="text" class="form-input" [(ngModel)]="settings.phone" />
            </div>
          </div>

          <div class="form-group mt-3">
            <label class="form-label">Showroom Address</label>
            <textarea rows="3" class="form-textarea" [(ngModel)]="settings.address"></textarea>
          </div>
        </div>

        <!-- Card 2: POS Receipt & Thermal Print Setup -->
        <div class="glass-card settings-card">
          <h3 class="card-title">🖨️ POS Receipt & Thermal Printer</h3>
          <p class="card-subtitle">Configure 80mm roll printer settings, return terms, and receipt footers.</p>

          <div class="form-group mt-3">
            <label class="form-label">Default Paper Printing Format</label>
            <div class="radio-group">
              <label class="radio-pill" [class.active]="settings.printFormat === '80mm'">
                <input type="radio" [(ngModel)]="settings.printFormat" value="80mm" />
                <span>80mm Thermal Receipt (Counter Standard)</span>
              </label>
              <label class="radio-pill" [class.active]="settings.printFormat === 'a4'">
                <input type="radio" [(ngModel)]="settings.printFormat" value="a4" />
                <span>Full Sheet A4 Tax Invoice</span>
              </label>
            </div>
          </div>

          <div class="form-group mt-3">
            <label class="form-label">Exchange & Return Policy Note (Printed on Bill)</label>
            <textarea rows="3" class="form-textarea" [(ngModel)]="settings.receiptFooter"></textarea>
          </div>

          <div class="form-group mt-3">
            <label class="form-label">Default Apparel GST Slab</label>
            <select class="form-select" [(ngModel)]="settings.defaultGstRate">
              <option [ngValue]="5">5% GST (Standard Garments <= ₹1,000)</option>
              <option [ngValue]="12">12% GST (Garments > ₹1,000)</option>
            </select>
          </div>

          <div class="form-group mt-3">
            <label class="checkbox-pill">
              <input type="checkbox" [(ngModel)]="settings.enableSoundAlerts" />
              <span>Enable audio feedback chime on successful barcode scan</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-page { padding: 24px; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; gap: 16px; }
    .brand-pill { display: inline-flex; align-items: center; gap: 8px; background: rgba(99, 102, 241, 0.12); border: 1px solid rgba(99, 102, 241, 0.25); color: #818cf8; padding: 4px 12px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; }
    .pill-dot { width: 6px; height: 6px; background: #818cf8; border-radius: 50%; }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #f8fafc; margin: 0; }
    .page-subtitle { color: #94a3b8; font-size: 0.88rem; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 12px; }

    .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    @media (max-width: 900px) { .settings-grid { grid-template-columns: 1fr; } }

    .settings-card { border-radius: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); padding: 22px; }
    .card-title { font-size: 1.15rem; font-weight: 700; color: #fff; margin: 0; }
    .card-subtitle { font-size: 0.78rem; color: #94a3b8; margin: 4px 0 0; }

    .form-group label { display: block; font-size: 0.75rem; color: #94a3b8; margin-bottom: 4px; }
    .form-input, .form-select, .form-textarea { width: 100%; background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 6px; color: #fff; padding: 0 10px; font-size: 0.85rem; }
    .form-input, .form-select { height: 38px; }
    .form-textarea { padding: 8px 10px; resize: vertical; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

    .radio-group { display: flex; flex-direction: column; gap: 8px; }
    .radio-pill { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: rgba(15, 23, 42, 0.5); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 6px; font-size: 0.82rem; color: #cbd5e1; cursor: pointer; }
    .radio-pill.active { border-color: #6366f1; background: rgba(99, 102, 241, 0.15); color: #818cf8; }

    .checkbox-pill { display: flex; align-items: center; gap: 8px; font-size: 0.82rem; color: #cbd5e1; cursor: pointer; }
  `]
})
export class ClothSettingsComponent implements OnInit {
  private notify = inject(NotificationService);

  settings: ClothShopSettings = {
    shopName: 'CLOTH HUB FASHION',
    tagline: 'Readymade Garments & Ethnic Retail Store',
    gstin: '27AABCB1234F1Z8',
    address: 'Shop No. 12-14, Fashion Street, MG Road, Mumbai - 400001',
    phone: '+91 98765 43210',
    receiptHeader: 'CLOTH HUB FASHION RETAIL',
    receiptFooter: 'EXCHANGE POLICY: Items can be exchanged within 7 days with original invoice and intact tags. No cash refunds.',
    defaultGstRate: 5,
    printFormat: '80mm',
    enableSoundAlerts: true,
    allowCreditSaleByDefault: true
  };

  ngOnInit(): void {
    const saved = localStorage.getItem('cloth_hub_shop_settings');
    if (saved) {
      try {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      } catch {}
    }
  }

  saveSettings(): void {
    localStorage.setItem('cloth_hub_shop_settings', JSON.stringify(this.settings));
    this.notify.success('Shop configuration and POS settings saved successfully!');
  }
}
