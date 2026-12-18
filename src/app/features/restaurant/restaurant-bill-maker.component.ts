import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';

interface BillRow {
  description: string;
  price: number;
  qty: number;
}

@Component({
  selector: 'app-restaurant-bill-maker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Restaurant Bill Maker</h1>
          <p class="shop-subtitle">Pick a template, edit any bill detail, see Live Preview, and print or save as PDF.</p>
        </div>
      </div>

      <div class="maker-grid">
        <!-- LEFT: BILL FORM -->
        <div class="shop-card form-panel">
          <!-- Template Selector -->
          <div class="sec-label">SELECT TEMPLATE</div>
          <div class="tpl-grid">
            <button type="button" (click)="template = 1" [class.tpl-active]="template === 1" class="tpl-btn">Template 1<br><small>Classic</small></button>
            <button type="button" (click)="template = 2" [class.tpl-active]="template === 2" class="tpl-btn">Template 2<br><small>Modern</small></button>
            <button type="button" (click)="template = 3" [class.tpl-active]="template === 3" class="tpl-btn">Template 3<br><small>Compact</small></button>
            <button type="button" (click)="template = 4" [class.tpl-active]="template === 4" class="tpl-btn">Template 4<br><small>Thermal 80mm</small></button>
          </div>

          <!-- Restaurant Details -->
          <div class="sec-label mt-3">RESTAURANT DETAILS</div>
          <div class="row-2">
            <div class="fg">
              <label>Restaurant Name *</label>
              <input type="text" [(ngModel)]="restaurantName" class="inp" />
            </div>
            <div class="fg">
              <label>GST No</label>
              <div class="gst-toggle">
                <label><input type="radio" name="gst" [value]="false" [(ngModel)]="hasGst" /> None</label>
                <label><input type="radio" name="gst" [value]="true" [(ngModel)]="hasGst" /> GST No</label>
              </div>
              @if (hasGst) {
                <input type="text" [(ngModel)]="gstNo" placeholder="e.g. 24AABCU9603R1ZM" class="inp mt-1" />
              }
            </div>
          </div>
          <div class="fg">
            <label>Restaurant Address</label>
            <textarea rows="2" [(ngModel)]="restaurantAddress" class="inp"></textarea>
          </div>

          <!-- Bill Details -->
          <div class="sec-label mt-3">BILL DETAILS</div>
          <div class="row-2">
            <div class="fg">
              <label>Table No</label>
              <input type="text" [(ngModel)]="tableNo" class="inp" />
            </div>
            <div class="fg">
              <label>Bill / Invoice Number</label>
              <input type="text" [(ngModel)]="billNo" class="inp" />
            </div>
          </div>
          <div class="row-2">
            <div class="fg">
              <label>Bill Date</label>
              <input type="date" [(ngModel)]="billDate" class="inp" />
            </div>
            <div class="fg">
              <label>Bill Time</label>
              <input type="text" [(ngModel)]="billTime" class="inp" />
            </div>
          </div>

          <!-- Customer Details -->
          <div class="sec-label mt-3">CUSTOMER DETAILS</div>
          <div class="fg">
            <label>Customer Name</label>
            <input type="text" [(ngModel)]="customerName" placeholder="Customer Name" class="inp" />
          </div>

          <!-- Order Details -->
          <div class="sec-label mt-3">ORDER DETAILS</div>
          <div class="items-box">
            @for (it of items; track $index) {
              <div class="item-row">
                <input type="text" [(ngModel)]="it.description" placeholder="Dish / Item" class="inp" style="flex:2;" />
                <input type="number" min="0" [(ngModel)]="it.price" placeholder="Rate" class="inp" style="width:85px;" />
                <input type="number" min="1" [(ngModel)]="it.qty" placeholder="Qty" class="inp" style="width:65px;" />
                <span class="row-tot">{{ currency }}{{ (it.price * it.qty).toFixed(2) }}</span>
                <button type="button" (click)="removeItem($index)" class="btn-x">&times;</button>
              </div>
            }
            <button type="button" (click)="addItem()" class="btn-add-row">+ Add Item</button>
          </div>

          <!-- Payment & Tax -->
          <div class="sec-label mt-3">PAYMENT &amp; TAX</div>
          <div class="row-3">
            <div class="fg">
              <label>Currency</label>
              <select [(ngModel)]="currency" class="inp">
                <option value="₹">INR (₹)</option>
                <option value="$">USD ($)</option>
              </select>
            </div>
            <div class="fg">
              <label>Payment Method</label>
              <select [(ngModel)]="paymentMethod" class="inp">
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="ONLINE">Online</option>
                <option value="CARD">Card</option>
              </select>
            </div>
            <div class="fg">
              <label>Tax %</label>
              <input type="number" min="0" [(ngModel)]="taxPercent" class="inp" />
            </div>
          </div>

          <div class="form-actions">
            <button type="button" (click)="clearForm()" class="btn-outline">Clear</button>
            <button type="button" (click)="printBill()" class="btn-print-main">🖨 Print / Save PDF</button>
          </div>
        </div>

        <!-- RIGHT: LIVE PREVIEW -->
        <div class="shop-card preview-panel">
          <div class="preview-head">
            <span>Live Preview</span>
            <span class="badge-prev">Template {{ template }}</span>
          </div>

          <div class="preview-stage">
            <div class="receipt-sheet" [class.tpl-1]="template === 1" [class.tpl-2]="template === 2" [class.tpl-3]="template === 3" [class.tpl-4]="template === 4">
              <div class="r-center">
                <div class="r-title">{{ restaurantName || 'RESTAURANT NAME' }}</div>
                @if (restaurantAddress) {
                  <div class="r-addr">{{ restaurantAddress }}</div>
                }
                @if (hasGst && gstNo) {
                  <div class="r-gst">GSTIN: {{ gstNo }}</div>
                }
                <div class="r-billno">BILL NO: {{ billNo }}</div>
              </div>

              <div class="r-dash"></div>

              <div class="r-flex">
                <span>TABLE: {{ tableNo || '-' }}</span>
                <span>DATE: {{ formattedDate() }}</span>
              </div>
              <div class="r-flex">
                <span>CUST: {{ (customerName || 'CUSTOMER').toUpperCase() }}</span>
                <span>TIME: {{ billTime }}</span>
              </div>

              <div class="r-dash"></div>

              <table class="r-table">
                <thead>
                  <tr>
                    <th>DESCRIPTION</th>
                    <th class="r-num">QTY</th>
                    <th class="r-num">RATE</th>
                    <th class="r-num">AMOUNT</th>
                  </tr>
                </thead>
              </table>
              <div class="r-dash" style="margin: 3px 0;"></div>
              <table class="r-table">
                <tbody>
                  @for (it of items; track $index) {
                    <tr>
                      <td>{{ (it.description || 'ITEM').toUpperCase() }}</td>
                      <td class="r-num">{{ it.qty }}</td>
                      <td class="r-num">{{ (it.price || 0).toFixed(2) }}</td>
                      <td class="r-num">{{ ((it.price || 0) * (it.qty || 0)).toFixed(2) }}</td>
                    </tr>
                  }
                </tbody>
              </table>

              <div class="r-dash"></div>

              <div class="r-sum"><span>SUB TOTAL</span><span>{{ currency }} {{ subTotal().toFixed(2) }}</span></div>
              <div class="r-sum"><span>CGST &#64; {{ (taxPercent / 2) }}%</span><span>{{ currency }} {{ halfTax().toFixed(2) }}</span></div>
              <div class="r-sum"><span>SGST &#64; {{ (taxPercent / 2) }}%</span><span>{{ currency }} {{ halfTax().toFixed(2) }}</span></div>
              <div class="r-sum"><span></span><span>( + ) PETC ROUNDED</span></div>

              <div class="r-dash"></div>

              <div class="r-grand"><span>TOTAL</span><span>{{ currency }} {{ Math.round(grossTotal()).toFixed(2) }}</span></div>

              <div class="r-dash"></div>

              <div class="r-taxnote">ABOVE PRICES INCLUDE TAXES</div>
              <div class="r-sum"><span>TOTAL GST</span><span>{{ currency }} {{ totalTax().toFixed(2) }}</span></div>
              <div class="r-sum"><span>NON-TAXABLE</span><span>{{ currency }} 0.00</span></div>

              <div class="r-dash"></div>

              <div class="r-sum" style="font-weight:700;"><span>PAID BY:</span><span>{{ paymentMethod }}</span></div>
              <div class="r-thanks">THANKS FOR YOUR VISIT! HAPPY JOURNEY</div>
              <div class="r-center" style="font-size:11px;font-weight:700;">{{ billTime }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }

    .maker-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 960px) { .maker-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .form-panel { display: flex; flex-direction: column; gap: 0.75rem; }
    .sec-label { font-size: 0.75rem; font-weight: 700; color: #0f766e; letter-spacing: 0.04em; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3rem; }
    .mt-1 { margin-top: 0.35rem; }
    .mt-3 { margin-top: 0.5rem; }

    .tpl-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
    .tpl-btn { padding: 0.55rem 0.4rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; font-size: 0.82rem; color: #334155; cursor: pointer; }
    .tpl-btn small { font-weight: 400; color: #64748b; font-size: 0.72rem; }
    .tpl-active { border: 2px solid #0f766e; background: #f0fdfa; color: #0f766e; }

    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .row-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem; }
    .fg { display: flex; flex-direction: column; gap: 0.28rem; }
    .fg label { font-size: 0.8rem; font-weight: 600; color: #334155; }
    .inp { width: 100%; padding: 0.52rem 0.7rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; color: #0f172a; background: #fff; outline: none; font-family: inherit; }
    .inp:focus { border-color: #0f766e; }
    .gst-toggle { display: flex; gap: 1rem; font-size: 0.82rem; padding: 0.25rem 0; }

    .items-box { display: flex; flex-direction: column; gap: 0.5rem; background: #f8fafc; padding: 0.75rem; border-radius: 10px; border: 1px solid #e2e8f0; }
    .item-row { display: flex; gap: 0.45rem; align-items: center; flex-wrap: wrap; }
    .row-tot { font-weight: 600; font-size: 0.85rem; min-width: 65px; text-align: right; }
    .btn-x { background: none; border: none; color: #dc2626; font-size: 1.2rem; cursor: pointer; }
    .btn-add-row { align-self: flex-start; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 0.35rem 0.75rem; border-radius: 7px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }

    .form-actions { display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem; }
    .btn-outline { background: #fff; color: #334155; border: 1px solid #cbd5e1; padding: 0.65rem 1.1rem; border-radius: 9px; font-weight: 600; cursor: pointer; }
    .btn-print-main { background: #0f766e; color: #fff; border: none; padding: 0.65rem 1.35rem; border-radius: 9px; font-weight: 700; cursor: pointer; }
    .btn-print-main:hover { background: #115e59; }

    /* Live Preview Panel */
    .preview-panel { position: sticky; top: 80px; }
    .preview-head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; color: #0f172a; margin-bottom: 0.85rem; }
    .badge-prev { font-size: 0.75rem; background: #f1f5f9; color: #475569; padding: 0.2rem 0.6rem; border-radius: 999px; }
    .preview-stage { background: #f1f5f9; padding: 1.25rem; border-radius: 12px; display: flex; justify-content: center; overflow-x: auto; }

    .receipt-sheet { background: #fff; color: #000; width: 100%; max-width: 310px; padding: 14px 12px; box-shadow: 0 6px 18px rgba(0,0,0,0.08); font-family: 'Courier New', Courier, monospace; font-size: 12px; line-height: 1.35; }
    .receipt-sheet.tpl-1 { font-family: Arial, sans-serif; max-width: 380px; border: 1px solid #cbd5e1; }
    .receipt-sheet.tpl-2 { font-family: 'Inter', Arial, sans-serif; max-width: 380px; border-top: 4px solid #0f766e; }
    .receipt-sheet.tpl-3 { font-size: 11px; max-width: 280px; }

    .r-center { text-align: center; }
    .r-title { font-size: 16px; font-weight: 800; text-transform: uppercase; }
    .r-addr, .r-gst { font-size: 11px; margin-top: 2px; }
    .r-billno { font-size: 12px; font-weight: 700; margin-top: 3px; }
    .r-dash { border-top: 2px dashed #000; margin: 7px 0; }
    .r-flex { display: flex; justify-content: space-between; font-size: 11px; }
    .r-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .r-table th { text-align: left; padding: 2px 0; }
    .r-table td { padding: 2px 0; }
    .r-num { text-align: right; white-space: nowrap; }
    .r-sum { display: flex; justify-content: space-between; font-size: 11.5px; padding: 1.5px 0; }
    .r-grand { display: flex; justify-content: space-between; font-size: 16px; font-weight: 800; padding: 3px 0; }
    .r-taxnote { text-align: center; font-size: 11px; font-weight: 700; margin: 4px 0; }
    .r-thanks { text-align: center; font-size: 11px; font-weight: 700; margin-top: 6px; }
  `]
})
export class RestaurantBillMakerComponent implements OnInit {
  protected readonly Math = Math;
  private dashboardService = inject(DashboardService);

  template = 4;
  restaurantName = 'RESTAURANT NAME';
  restaurantAddress = 'RESTAURANT ADDRESS';
  hasGst = true;
  gstNo = '24AABCU9603R1ZM';
  tableNo = '13';
  billNo = '2239';
  billDate = new Date().toLocaleDateString('en-CA');
  billTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  customerName = 'CUSTOMER NAME';
  currency = '₹';
  paymentMethod = 'CASH';
  taxPercent = 5;

  items: BillRow[] = [
    { description: 'Paneer Tikka', price: 240, qty: 1 },
    { description: 'Butter Naan', price: 50, qty: 2 }
  ];

  ngOnInit(): void {
    this.dashboardService.getBusinessProfile().subscribe({
      next: (res) => {
        if (res.data?.name) this.restaurantName = res.data.name;
        if (res.data?.address) this.restaurantAddress = res.data.address;
        const data = res.data as any;
        if (data?.gstin || data?.taxId) this.gstNo = data.gstin || data.taxId;
      },
      error: () => {}
    });
  }

  addItem(): void {
    this.items.push({ description: '', price: 0, qty: 1 });
  }

  removeItem(i: number): void {
    if (this.items.length > 1) this.items.splice(i, 1);
  }

  grossTotal(): number {
    return this.items.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 0), 0);
  }

  subTotal(): number {
    const t = Number(this.taxPercent || 0);
    return t > 0 ? this.grossTotal() / (1 + t / 100) : this.grossTotal();
  }

  totalTax(): number {
    return this.grossTotal() - this.subTotal();
  }

  halfTax(): number {
    return this.totalTax() / 2;
  }

  formattedDate(): string {
    if (!this.billDate) return '';
    return new Date(this.billDate + 'T00:00:00')
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .toUpperCase();
  }

  clearForm(): void {
    this.customerName = '';
    this.items = [{ description: '', price: 0, qty: 1 }];
  }

  printBill(): void {
    const sheet = document.querySelector('.receipt-sheet');
    if (!sheet) return;
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bill ${this.billNo}</title>
        <style>
          @page { size: ${this.template === 4 || this.template === 3 ? '80mm auto' : 'A4 portrait'}; margin: 6mm; }
          body { margin: 0; padding: 10px; background: #fff; color: #000; display: flex; justify-content: center; }
          .receipt-sheet { width: 100%; max-width: ${this.template === 4 || this.template === 3 ? '300px' : '420px'}; font-family: ${this.template === 1 || this.template === 2 ? 'Arial, sans-serif' : "'Courier New', Courier, monospace"}; font-size: 12px; line-height: 1.35; }
          .r-center { text-align: center; }
          .r-title { font-size: 16px; font-weight: 800; text-transform: uppercase; }
          .r-addr, .r-gst { font-size: 11px; margin-top: 2px; }
          .r-billno { font-size: 12px; font-weight: 700; margin-top: 3px; }
          .r-dash { border-top: 2px dashed #000; margin: 7px 0; }
          .r-flex { display: flex; justify-content: space-between; font-size: 11px; }
          .r-table { width: 100%; border-collapse: collapse; font-size: 11px; }
          .r-table th { text-align: left; padding: 2px 0; }
          .r-table td { padding: 2px 0; }
          .r-num { text-align: right; white-space: nowrap; }
          .r-sum { display: flex; justify-content: space-between; font-size: 11.5px; padding: 1.5px 0; }
          .r-grand { display: flex; justify-content: space-between; font-size: 16px; font-weight: 800; padding: 3px 0; }
          .r-taxnote { text-align: center; font-size: 11px; font-weight: 700; margin: 4px 0; }
          .r-thanks { text-align: center; font-size: 11px; font-weight: 700; margin-top: 6px; }
        </style>
      </head>
      <body>${sheet.outerHTML}</body>
      </html>
    `;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }, 200);
    }
  }
}
