import { Component, inject, signal } from '@angular/core';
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
          <h1 class="shop-title">Menu Master</h1>
          <p class="shop-subtitle">Add or update dishes, prices, and availability.</p>
        </div>
      </div>

      <div class="menu-master-grid">
        <div class="shop-card">
          <h3 class="card-title">+ Add Dish</h3>
          <div class="form-stack">
            <div class="form-group">
              <label>Dish Name *</label>
              <input type="text" [(ngModel)]="form.name" placeholder="e.g. Masala Dosa" class="shop-input" />
            </div>
            <div class="form-group">
              <label>Category</label>
              <select [(ngModel)]="form.category" class="shop-input">
                <option value="Starters">Starters</option>
                <option value="Main Course">Main Course</option>
                <option value="Breads">Breads</option>
                <option value="Rice & Biryani">Rice &amp; Biryani</option>
                <option value="Snacks & Fast Food">Snacks &amp; Fast Food</option>
                <option value="Drinks">Drinks</option>
                <option value="Desserts">Desserts</option>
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
            <button (click)="addDish()" class="btn-orange">Save Dish</button>
          </div>
        </div>

        <div class="shop-card">
          <h3 class="card-title">Menu Items ({{ rest.menu().length }})</h3>
          <div class="table-wrap">
            <table class="shop-table">
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Category</th>
                  <th class="text-right">Price</th>
                  <th>Available</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (m of rest.menu(); track m.id) {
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
                      <button (click)="remove(m.id)" class="del-btn">&times;</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .shop-page { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem; }
    .shop-header { display: flex; justify-content: space-between; align-items: center; }
    .shop-title { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .shop-subtitle { font-size: 0.9rem; color: #64748b; margin: 0.25rem 0 0; }
    .menu-master-grid { display: grid; grid-template-columns: 350px 1fr; gap: 1.25rem; align-items: start; }
    @media (max-width: 900px) { .menu-master-grid { grid-template-columns: 1fr; } }

    .shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .card-title { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    .form-stack { display: flex; flex-direction: column; gap: 0.85rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
    .form-group label { font-size: 0.82rem; font-weight: 600; color: #334155; }
    .shop-input { width: 100%; padding: 0.58rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.875rem; color: #0f172a; background: #fff; outline: none; }
    .check-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; font-weight: 600; color: #334155; }
    .btn-orange { background: #ea580c; color: #fff; padding: 0.7rem; border-radius: 10px; border: none; font-weight: 700; cursor: pointer; }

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
    .del-btn { background: none; border: none; color: #dc2626; font-size: 1.25rem; cursor: pointer; }
  `]
})
export class RestaurantMenuComponent {
  rest = inject(RestaurantService);
  private notify = inject(NotificationService);

  form = { name: '', category: 'Main Course', price: 150, isVeg: true };

  addDish(): void {
    if (!this.form.name.trim()) {
      this.notify.warning('Name Required', 'Enter a dish name.');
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

  toggleAvail(m: any): void {
    this.rest.updateMenuItem(m.id, { isAvailable: !m.isAvailable });
  }

  remove(id: string): void {
    this.rest.deleteMenuItem(id);
  }
}
