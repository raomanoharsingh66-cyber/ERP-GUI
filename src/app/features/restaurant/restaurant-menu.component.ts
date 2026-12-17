import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RestaurantService } from '../../core/services/restaurant.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-restaurant-menu',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shop-page">
      <div class="shop-header">
        <div>
          <h1 class="shop-title">Menu &amp; Category Master</h1>
          <p class="shop-subtitle">Add, edit, or delete dishes and menu categories.</p>
        </div>
        <div class="tab-pills">
          <button (click)="tab.set('dishes')" [class.tab-active]="tab() === 'dishes'" class="tab-btn">
            🍽 Dishes ({{ rest.menu().length }})
          </button>
          <button (click)="tab.set('categories')" [class.tab-active]="tab() === 'categories'" class="tab-btn">
            🏷️ Categories ({{ rest.categories().length }})
          </button>
        </div>
      </div>

      <!-- TAB 1: DISHES -->
      @if (tab() === 'dishes') {
        <div class="menu-master-grid">
          <div class="shop-card">
            <h3 class="card-title">{{ editingDishId() ? 'Edit Dish' : '+ Add Dish' }}</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Dish Name *</label>
                <input type="text" [(ngModel)]="form.name" placeholder="e.g. Masala Dosa" class="shop-input" />
              </div>
              <div class="form-group">
                <label>Category</label>
                <select [(ngModel)]="form.category" class="shop-input">
                  @for (c of rest.categories(); track c) {
                    <option [value]="c">{{ c }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Price (₹) *</label>
                <input type="number" min="0" [(ngModel)]="form.price" class="shop-input" />
              </div>
              <label class="check-row">
                <input type="checkbox" [(ngModel)]="form.isVeg" />
                <span>Pure Veg Item</span>
              </label>
              <div class="btn-row">
                <button (click)="saveDish()" class="btn-orange">
                  {{ editingDishId() ? 'Update Dish' : 'Save Dish' }}
                </button>
                @if (editingDishId()) {
                  <button type="button" (click)="cancelEditDish()" class="btn-cancel">Cancel</button>
                }
              </div>
            </div>
          </div>

          <div class="shop-card">
            <div class="list-head">
              <h3 class="card-title" style="margin:0">Menu Items ({{ filteredMenu().length }})</h3>
              <input
                type="text"
                [(ngModel)]="dishSearch"
                (ngModelChange)="dishSearchSignal.set($event)"
                placeholder="Search dish..."
                class="shop-input"
                style="max-width: 240px;" />
            </div>
            <div class="table-wrap">
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Dish</th>
                    <th>Category</th>
                    <th class="text-right">Price</th>
                    <th>Status</th>
                    <th class="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of filteredMenu(); track m.id) {
                    <tr>
                      <td>
                        <span class="veg-dot" [class.nonveg]="!m.isVeg"></span>
                        <span class="font-semibold">{{ m.name }}</span>
                      </td>
                      <td>{{ m.category }}</td>
                      <td class="text-right font-semibold">₹{{ m.price }}</td>
                      <td>
                        <button (click)="toggleAvail(m)" class="avail-btn" [class.avail-off]="!m.isAvailable">
                          {{ m.isAvailable ? 'Available' : 'Out' }}
                        </button>
                      </td>
                      <td class="text-right">
                        <div class="row-actions">
                          <button (click)="editDish(m)" class="btn-edit">Edit</button>
                          <button (click)="removeDish(m.id)" class="btn-del">Delete</button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- TAB 2: CATEGORIES -->
      @if (tab() === 'categories') {
        <div class="menu-master-grid">
          <div class="shop-card">
            <h3 class="card-title">{{ editingCat() ? 'Edit Category' : '+ Add Category' }}</h3>
            <div class="form-stack">
              <div class="form-group">
                <label>Category Name *</label>
                <input type="text" [(ngModel)]="catName" placeholder="e.g. Chinese, South Indian" class="shop-input" />
              </div>
              <div class="btn-row">
                <button (click)="saveCategory()" class="btn-orange">
                  {{ editingCat() ? 'Update Category' : 'Save Category' }}
                </button>
                @if (editingCat()) {
                  <button type="button" (click)="cancelEditCat()" class="btn-cancel">Cancel</button>
                }
              </div>
            </div>
          </div>

          <div class="shop-card">
            <h3 class="card-title">Categories List ({{ rest.categories().length }})</h3>
            <div class="table-wrap">
              <table class="shop-table">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th class="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of rest.categories(); track c) {
                    <tr>
                      <td class="font-semibold">{{ c }}</td>
                      <td class="text-right">
                        <div class="row-actions">
                          <button (click)="editCategory(c)" class="btn-edit">Edit</button>
                          <button (click)="removeCategory(c)" class="btn-del">Delete</button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }

    .tab-pills { display: flex; gap: 0.5rem; background: #e2e8f0; padding: 0.3rem; border-radius: 10px; }
    .tab-btn { padding: 0.5rem 1rem; border-radius: 8px; border: none; background: transparent; font-weight: 600; font-size: 0.875rem; color: #475569; cursor: pointer; }
    .tab-active { background: #fff; color: #ea580c; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .menu-master-grid { display: grid; grid-template-columns: 350px 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .menu-master-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    .list-head { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.9rem; flex-wrap: wrap; }
    .form-stack { display: flex; flex-direction: column; gap: 0.85rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
    .form-group label { font-size: 0.82rem; font-weight: 600; color: #334155; }
    .shop-input { width: 100%; padding: 0.58rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .check-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; font-weight: 600; color: #334155; }
    .btn-row { display: flex; gap: 0.5rem; }
    .btn-orange { flex: 1; background: #ea580c; color: #fff; padding: 0.7rem; border-radius: 10px; border: none; font-weight: 700; cursor: pointer; }
    .btn-cancel { background: #fff; color: #475569; padding: 0.7rem 1rem; border-radius: 10px; border: 1px solid #cbd5e1; font-weight: 600; cursor: pointer; }

    .table-wrap { overflow-x: auto; }
    .shop-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .shop-table th { text-align: left; padding: 0.65rem 0.5rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shop-table td { padding: 0.7rem 0.5rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .text-right { text-align: right !important; }
    .font-semibold { font-weight: 600; }
    .veg-dot { width: 9px; height: 9px; border-radius: 50%; background: #16a34a; display: inline-block; margin-right: 0.45rem; }
    .veg-dot.nonveg { background: #dc2626; }
    .avail-btn { background: #dcfce7; color: #15803d; border: none; padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; cursor: pointer; }
    .avail-off { background: #fee2e2; color: #b91c1c; }
    .row-actions { display: inline-flex; gap: 0.4rem; }
    .btn-edit { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 0.28rem 0.65rem; border-radius: 6px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
    .btn-del { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 0.28rem 0.65rem; border-radius: 6px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
  `]
})
export class RestaurantMenuComponent {
  rest = inject(RestaurantService);
  private notify = inject(NotificationService);

  tab = signal<'dishes' | 'categories'>('dishes');
  editingDishId = signal<string | null>(null);
  editingCat = signal<string | null>(null);

  dishSearch = '';
  dishSearchSignal = signal('');

  form = { name: '', category: this.rest.categories()[0] || 'Main Course', price: 150, isVeg: true };
  catName = '';

  filteredMenu = computed(() => {
    const q = this.dishSearchSignal().trim().toLowerCase();
    if (!q) return this.rest.menu();
    return this.rest.menu().filter(m =>
      m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  });

  saveDish(): void {
    if (!this.form.name.trim()) {
      this.notify.warning('Name Required', 'Enter a dish name.');
      return;
    }
    const editId = this.editingDishId();
    if (editId) {
      this.rest.updateMenuItem(editId, {
        name: this.form.name.trim(),
        category: this.form.category,
        price: Number(this.form.price || 0),
        isVeg: this.form.isVeg
      });
      this.notify.success('Dish Updated', `${this.form.name} updated.`);
      this.cancelEditDish();
      return;
    }

    this.rest.addMenuItem({
      name: this.form.name.trim(),
      category: this.form.category,
      price: Number(this.form.price || 0),
      isVeg: this.form.isVeg,
      isAvailable: true
    });
    this.notify.success('Dish Added', `${this.form.name} added to menu.`);
    this.form = { name: '', category: this.form.category, price: 150, isVeg: true };
  }

  editDish(m: any): void {
    this.editingDishId.set(m.id);
    this.form = {
      name: m.name,
      category: m.category,
      price: m.price,
      isVeg: m.isVeg
    };
  }

  cancelEditDish(): void {
    this.editingDishId.set(null);
    this.form = { name: '', category: this.rest.categories()[0] || 'Main Course', price: 150, isVeg: true };
  }

  toggleAvail(m: any): void {
    this.rest.updateMenuItem(m.id, { isAvailable: !m.isAvailable });
  }

  removeDish(id: string): void {
    this.rest.deleteMenuItem(id);
    if (this.editingDishId() === id) this.cancelEditDish();
  }

  saveCategory(): void {
    if (!this.catName.trim()) {
      this.notify.warning('Name Required', 'Enter a category name.');
      return;
    }
    const old = this.editingCat();
    if (old) {
      this.rest.renameCategory(old, this.catName.trim());
      this.notify.success('Category Updated', `${old} renamed to ${this.catName.trim()}.`);
      this.cancelEditCat();
      return;
    }
    this.rest.addCategory(this.catName.trim());
    this.notify.success('Category Added', `${this.catName.trim()} added.`);
    this.catName = '';
  }

  editCategory(c: string): void {
    this.editingCat.set(c);
    this.catName = c;
  }

  cancelEditCat(): void {
    this.editingCat.set(null);
    this.catName = '';
  }

  removeCategory(c: string): void {
    this.rest.deleteCategory(c);
    if (this.editingCat() === c) this.cancelEditCat();
  }
}
