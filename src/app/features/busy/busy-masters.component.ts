import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BusyAccountingService } from '../../core/services/busy-accounting.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-busy-masters',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Accounting &amp; Inventory Masters</h1>
          <p class="shop-subtitle">Manage Account Ledgers, Account Groups, Items, Godowns, and Cost Centres.</p>
        </div>
      </div>

      <div class="tab-bar">
        <button (click)="tab.set('ledgers')" [class.tab-active]="tab() === 'ledgers'" class="tab-btn">📒 Account Ledgers ({{ ledgers().length }})</button>
        <button (click)="tab.set('groups')" [class.tab-active]="tab() === 'groups'" class="tab-btn">🗂 Account Groups ({{ groups().length }})</button>
        <button (click)="tab.set('items')" [class.tab-active]="tab() === 'items'" class="tab-btn">📦 Items &amp; Stock ({{ items().length }})</button>
        <button (click)="tab.set('godowns')" [class.tab-active]="tab() === 'godowns'" class="tab-btn">🏭 Godowns &amp; Cost Centres</button>
      </div>

      <!-- TAB 1: ACCOUNT LEDGERS -->
      @if (tab() === 'ledgers') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">{{ editingLedgerId() ? 'Edit Ledger' : '+ New Account Ledger' }}</h3>
            <div class="form-stack">
              <div class="fg"><label>Ledger Name *</label><input type="text" [(ngModel)]="ledgerForm.ledgerName" placeholder="e.g. Rahul Traders / HDFC Bank" class="inp" /></div>
              <div class="fg">
                <label>Account Group *</label>
                <select [(ngModel)]="ledgerForm.groupId" class="inp">
                  @for (g of groups(); track g.groupId) {
                    <option [value]="g.groupId">{{ g.groupName }} ({{ g.nature }})</option>
                  }
                </select>
              </div>
              <div class="row-2">
                <div class="fg"><label>Opening Balance (₹)</label><input type="number" [(ngModel)]="ledgerForm.openingBalance" class="inp" /></div>
                <div class="fg">
                  <label>Dr / Cr</label>
                  <select [(ngModel)]="ledgerForm.openingBalanceType" class="inp">
                    <option value="Dr">Dr</option>
                    <option value="Cr">Cr</option>
                  </select>
                </div>
              </div>
              <div class="row-2">
                <div class="fg"><label>Phone</label><input type="text" [(ngModel)]="ledgerForm.phone" class="inp" /></div>
                <div class="fg"><label>GSTIN</label><input type="text" [(ngModel)]="ledgerForm.gstin" class="inp" /></div>
              </div>
              <div class="fg"><label>Address</label><input type="text" [(ngModel)]="ledgerForm.address" class="inp" /></div>
              <div class="btn-row">
                <button (click)="saveLedger()" class="btn-teal">{{ editingLedgerId() ? 'Update Ledger' : 'Save Ledger' }}</button>
                @if (editingLedgerId()) {
                  <button (click)="cancelEditLedger()" class="btn-outline">Cancel</button>
                }
              </div>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Ledgers List</h3>
            <div class="table-wrap">
              <table class="shop-table">
                <thead><tr><th>Ledger</th><th>Group</th><th class="text-right">Opening</th><th class="text-right">Closing</th><th class="text-right">Edit</th></tr></thead>
                <tbody>
                  @for (l of ledgers(); track l.ledgerId) {
                    <tr>
                      <td class="font-semibold">{{ l.ledgerName }}<div class="sub">{{ l.phone || l.gstin || '' }}</div></td>
                      <td>{{ l.groupName }}</td>
                      <td class="text-right">₹{{ l.openingBalance.toLocaleString('en-IN') }} {{ l.openingBalanceType }}</td>
                      <td class="text-right font-semibold">₹{{ l.currentBalance.toLocaleString('en-IN') }} {{ l.currentBalanceType }}</td>
                      <td class="text-right"><button (click)="editLedger(l)" class="btn-mini">Edit</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- TAB 2: ACCOUNT GROUPS -->
      @if (tab() === 'groups') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">+ New Account Group</h3>
            <div class="form-stack">
              <div class="fg"><label>Group Name *</label><input type="text" [(ngModel)]="groupForm.groupName" class="inp" /></div>
              <div class="fg">
                <label>Nature</label>
                <select [(ngModel)]="groupForm.nature" class="inp">
                  <option value="Asset">Asset</option>
                  <option value="Liability">Liability</option>
                  <option value="Income">Income</option>
                  <option value="Expense">Expense</option>
                </select>
              </div>
              <button (click)="saveGroup()" class="btn-teal">Save Group</button>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Chart of Account Groups</h3>
            <table class="shop-table">
              <thead><tr><th>Group Name</th><th>Nature</th><th>Type</th></tr></thead>
              <tbody>
                @for (g of groups(); track g.groupId) {
                  <tr>
                    <td class="font-semibold">{{ g.groupName }}</td>
                    <td>{{ g.nature }}</td>
                    <td>{{ g.isSystemGroup ? 'System' : 'Custom' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 3: ITEMS -->
      @if (tab() === 'items') {
        <div class="master-grid">
          <div class="shop-card">
            <h3 class="card-title">+ New Inventory Item</h3>
            <div class="form-stack">
              <div class="fg"><label>Item Name *</label><input type="text" [(ngModel)]="itemForm.itemName" class="inp" /></div>
              <div class="row-2">
                <div class="fg"><label>Item Code</label><input type="text" [(ngModel)]="itemForm.itemCode" placeholder="Auto" class="inp" /></div>
                <div class="fg"><label>HSN Code</label><input type="text" [(ngModel)]="itemForm.hsnCode" class="inp" /></div>
              </div>
              <div class="row-2">
                <div class="fg">
                  <label>Unit</label>
                  <select [(ngModel)]="itemForm.unitId" class="inp">
                    @for (u of units(); track u.id) {
                      <option [value]="u.id">{{ u.name }} ({{ u.code }})</option>
                    }
                  </select>
                </div>
                <div class="fg">
                  <label>GST Slab</label>
                  <select [(ngModel)]="itemForm.gstMasterId" class="inp">
                    @for (g of gstSlabs(); track g.id) {
                      <option [value]="g.id">{{ g.name }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row-2">
                <div class="fg"><label>Purchase Rate (₹)</label><input type="number" [(ngModel)]="itemForm.purchasePrice" class="inp" /></div>
                <div class="fg"><label>Sale Rate (₹)</label><input type="number" [(ngModel)]="itemForm.salePrice" class="inp" /></div>
              </div>
              <div class="row-2">
                <div class="fg"><label>Opening Qty</label><input type="number" [(ngModel)]="itemForm.openingQty" class="inp" /></div>
                <div class="fg"><label>Min Reorder Level</label><input type="number" [(ngModel)]="itemForm.reorderLevel" class="inp" /></div>
              </div>
              <button (click)="saveItem()" class="btn-teal">Save Item</button>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Items &amp; Closing Stock</h3>
            <div class="table-wrap">
              <table class="shop-table">
                <thead><tr><th>Item</th><th>HSN</th><th>GST</th><th class="text-right">Sale Rate</th><th class="text-right">Stock</th></tr></thead>
                <tbody>
                  @for (i of items(); track i.itemId) {
                    <tr>
                      <td class="font-semibold">{{ i.itemName }}<div class="sub">{{ i.itemCode }}</div></td>
                      <td>{{ i.hsnCode || '-' }}</td>
                      <td>{{ i.taxName }}</td>
                      <td class="text-right">₹{{ i.salePrice }}</td>
                      <td class="text-right font-semibold">{{ i.currentStock }} {{ i.unitSymbol }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- TAB 4: GODOWNS & COST CENTRES -->
      @if (tab() === 'godowns') {
        <div class="row-2">
          <div class="shop-card">
            <h3 class="card-title">Godowns / Warehouses</h3>
            <div class="inline-add">
              <input type="text" [(ngModel)]="newGodownName" placeholder="New Godown Name" class="inp" />
              <button (click)="addGodown()" class="btn-teal">Add</button>
            </div>
            <ul class="simple-list">
              @for (gd of godowns(); track gd.id) {
                <li>{{ gd.name }} {{ gd.isDefault ? '(Default)' : '' }}</li>
              }
            </ul>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Cost Centres</h3>
            <div class="inline-add">
              <input type="text" [(ngModel)]="newCostCentreName" placeholder="New Cost Centre" class="inp" />
              <button (click)="addCostCentre()" class="btn-teal">Add</button>
            </div>
            <ul class="simple-list">
              @for (cc of costCentres(); track cc.costCentreId) {
                <li>{{ cc.costCentreName }}</li>
              }
            </ul>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .tab-bar { display: flex; gap: 0.5rem; flex-wrap: wrap; background: #fff; padding: 0.5rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .tab-btn { padding: 0.6rem 1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-active { background: #f0fdfa !important; color: #0f766e !important; }
    .master-grid { display: grid; grid-template-columns: 360px 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .master-grid { grid-template-columns: 1fr; } }
    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    .form-stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .fg { display: flex; flex-direction: column; gap: 0.25rem; }
    .fg label { font-size: 0.8rem; font-weight: 600; color: #334155; }
    .inp { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .btn-row { display: flex; gap: 0.5rem; }
    .btn-teal { flex: 1; background: #0f766e; color: #fff; padding: 0.65rem 1rem; border-radius: 9px; font-weight: 600; border: none; cursor: pointer; }
    .btn-outline { background: #fff; color: #334155; padding: 0.65rem 1rem; border-radius: 9px; font-weight: 600; border: 1px solid #cbd5e1; cursor: pointer; }
    .table-wrap { overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    .shop-table th { text-align: left; padding: 0.6rem 0.5rem; color: #64748b; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.65rem 0.5rem; border-bottom: 1px solid #f1f5f9; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .sub { font-size: 0.74rem; color: #94a3b8; }
    .btn-mini { padding: 0.28rem 0.6rem; border-radius: 6px; border: 1px solid #99f6e4; background: #f0fdfa; color: #0f766e; font-weight: 600; cursor: pointer; font-size: 0.78rem; }
    .inline-add { display: flex; gap: 0.5rem; margin-bottom: 0.9rem; }
    .simple-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.9rem; }
    .simple-list li { padding: 0.55rem 0.75rem; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
  `]
})
export class BusyMastersComponent implements OnInit {
  private busy = inject(BusyAccountingService);
  private notify = inject(NotificationService);

  tab = signal<'ledgers' | 'groups' | 'items' | 'godowns'>('ledgers');
  groups = signal<any[]>([]);
  ledgers = signal<any[]>([]);
  items = signal<any[]>([]);
  units = signal<any[]>([]);
  gstSlabs = signal<any[]>([]);
  godowns = signal<any[]>([]);
  costCentres = signal<any[]>([]);

  editingLedgerId = signal<string | null>(null);
  ledgerForm: any = { ledgerName: '', groupId: '', openingBalance: 0, openingBalanceType: 'Dr', phone: '', gstin: '', address: '' };
  groupForm = { groupName: '', nature: 'Expense' };
  itemForm: any = { itemName: '', itemCode: '', hsnCode: '', unitId: '', gstMasterId: '', purchasePrice: 0, salePrice: 0, openingQty: 0, reorderLevel: 5 };
  newGodownName = '';
  newCostCentreName = '';

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    const cId = this.busy.activeCompanyId();
    const fyId = this.busy.activeFyId();
    if (!cId || !fyId) return;

    this.busy.getAccountGroups(cId).subscribe(res => {
      const list = res.data || [];
      this.groups.set(list);
      if (list.length > 0 && !this.ledgerForm.groupId) this.ledgerForm.groupId = list[0].groupId;
    });
    this.busy.getLedgers(cId, fyId).subscribe(res => this.ledgers.set(res.data || []));
    this.busy.getItems(cId, fyId).subscribe(res => this.items.set(res.data || []));
    this.busy.getUnits(cId).subscribe(res => {
      const list = res.data || [];
      this.units.set(list);
      if (list.length > 0 && !this.itemForm.unitId) this.itemForm.unitId = list[0].id;
    });
    this.busy.getGstMasters(cId).subscribe(res => {
      const list = res.data || [];
      this.gstSlabs.set(list);
      if (list.length > 0 && !this.itemForm.gstMasterId) this.itemForm.gstMasterId = list[0].id;
    });
    this.busy.getGodowns(cId).subscribe(res => this.godowns.set(res.data || []));
    this.busy.getCostCentres(cId).subscribe(res => this.costCentres.set(res.data || []));
  }

  editLedger(l: any): void {
    this.editingLedgerId.set(l.ledgerId);
    this.ledgerForm = { ...l };
  }

  cancelEditLedger(): void {
    this.editingLedgerId.set(null);
    this.ledgerForm = { ledgerName: '', groupId: this.groups()[0]?.groupId || '', openingBalance: 0, openingBalanceType: 'Dr', phone: '', gstin: '', address: '' };
  }

  saveLedger(): void {
    const cId = this.busy.activeCompanyId();
    if (!cId || !this.ledgerForm.ledgerName.trim()) return;
    const payload = { ...this.ledgerForm, companyId: cId };
    const id = this.editingLedgerId();
    const obs = id ? this.busy.updateLedger(id, payload) : this.busy.createLedger(payload);
    obs.subscribe({
      next: () => {
        this.notify.success('Saved', 'Ledger saved successfully.');
        this.cancelEditLedger();
        this.loadAll();
      },
      error: (err) => this.notify.error('Error', err?.error?.message || 'Failed to save ledger.')
    });
  }

  saveGroup(): void {
    const cId = this.busy.activeCompanyId();
    if (!cId || !this.groupForm.groupName.trim()) return;
    this.busy.createAccountGroup({ ...this.groupForm, companyId: cId }).subscribe({
      next: () => {
        this.notify.success('Saved', 'Account Group created.');
        this.groupForm.groupName = '';
        this.loadAll();
      }
    });
  }

  saveItem(): void {
    const cId = this.busy.activeCompanyId();
    const fyId = this.busy.activeFyId();
    if (!cId || !fyId || !this.itemForm.itemName.trim()) return;
    this.busy.createItem({ ...this.itemForm, companyId: cId, financialYearId: fyId }).subscribe({
      next: () => {
        this.notify.success('Saved', 'Item created.');
        this.itemForm = { ...this.itemForm, itemName: '', itemCode: '', hsnCode: '', openingQty: 0 };
        this.loadAll();
      },
      error: (err) => this.notify.error('Error', err?.error?.message || 'Failed to save item.')
    });
  }

  addGodown(): void {
    const cId = this.busy.activeCompanyId();
    if (!cId || !this.newGodownName.trim()) return;
    this.busy.createGodown(cId, this.newGodownName).subscribe(() => {
      this.newGodownName = '';
      this.loadAll();
    });
  }

  addCostCentre(): void {
    const cId = this.busy.activeCompanyId();
    if (!cId || !this.newCostCentreName.trim()) return;
    this.busy.createCostCentre({ companyId: cId, costCentreName: this.newCostCentreName }).subscribe(() => {
      this.newCostCentreName = '';
      this.loadAll();
    });
  }
}
