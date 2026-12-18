import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/main-layout.component';
import { LoginComponent } from './features/auth/login.component';
import { RegisterBusinessComponent } from './features/auth/register-business.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProductsListComponent } from './features/inventory/products-list.component';
import { StockManagementComponent } from './features/inventory/stock-management.component';
import { UsersListComponent } from './features/settings/users/users-list.component';
import { RolesListComponent } from './features/settings/roles/roles-list.component';

import { SalesInvoicesListComponent } from './features/sales/sales-invoices-list.component';
import { CreateInvoiceComponent } from './features/sales/create-invoice.component';
import { CustomersListComponent } from './features/sales/customers-list.component';

import { PurchaseOrdersListComponent } from './features/purchases/purchase-orders-list.component';
import { PurchaseBillsListComponent } from './features/purchases/purchase-bills-list.component';
import { SuppliersListComponent } from './features/purchases/suppliers-list.component';

import { ChartOfAccountsComponent } from './features/accounting/chart-of-accounts.component';
import { JournalEntriesComponent } from './features/accounting/journal-entries.component';
import { FinancialReportsComponent } from './features/accounting/financial-reports.component';

import { AuditLogsListComponent } from './features/settings/audit-logs/audit-logs-list.component';
import { BusinessProfileComponent } from './features/settings/business/business-profile.component';
import { SmartPurchaseAssistantComponent } from './features/ai-assistant/smart-purchase-assistant.component';
import { ModuleSelectionComponent } from './features/modules/module-selection.component';
import { ClothDashboardComponent } from './features/cloth-hub/dashboard/cloth-dashboard.component';
import { ClothProductsComponent } from './features/cloth-hub/masters/cloth-products.component';
import { ClothMastersHubComponent } from './features/cloth-hub/masters/cloth-masters-hub.component';
import { ClothInventoryStockComponent } from './features/cloth-hub/inventory/cloth-inventory-stock.component';
import { ClothBoxPackComponent } from './features/cloth-hub/inventory/cloth-box-pack.component';
import { ClothStockAdjustmentComponent } from './features/cloth-hub/inventory/cloth-stock-adjustment.component';
import { ClothSuppliersComponent } from './features/cloth-hub/purchase/cloth-suppliers.component';
import { ClothPurchaseEntryComponent } from './features/cloth-hub/purchase/cloth-purchase-entry.component';
import { ClothPurchaseReturnsComponent } from './features/cloth-hub/purchase/cloth-purchase-returns.component';
import { ClothPosComponent } from './features/cloth-hub/sales/cloth-pos.component';
import { ClothSalesInvoicesComponent } from './features/cloth-hub/sales/cloth-sales-invoices.component';
import { ClothSalesReturnsComponent } from './features/cloth-hub/sales/cloth-sales-returns.component';
import { ClothReportsComponent } from './features/cloth-hub/reports/cloth-reports.component';
import { ClothCustomersComponent } from './features/cloth-hub/customers/cloth-customers.component';
import { ClothExpensesComponent } from './features/cloth-hub/expenses/cloth-expenses.component';
import { ClothSettingsComponent } from './features/cloth-hub/settings/cloth-settings.component';
import { ShopDashboardComponent } from './features/shop/shop-dashboard.component';
import { ShopStockComponent } from './features/shop/shop-stock.component';
import { ShopSalesComponent } from './features/shop/shop-sales.component';
import { ShopPurchaseComponent } from './features/shop/shop-purchase.component';
import { ShopMastersComponent } from './features/shop/shop-masters.component';
import { ShopReportsComponent } from './features/shop/shop-reports.component';
import { ShopOffersComponent } from './features/shop/shop-offers.component';
import { ShopReturnsComponent } from './features/shop/shop-returns.component';
import { RestaurantTablesComponent } from './features/restaurant/restaurant-tables.component';
import { RestaurantPosComponent } from './features/restaurant/restaurant-pos.component';
import { RestaurantKitchenComponent } from './features/restaurant/restaurant-kitchen.component';
import { RestaurantMenuComponent } from './features/restaurant/restaurant-menu.component';
import { RestaurantReportsComponent } from './features/restaurant/restaurant-reports.component';
import { RestaurantBillMakerComponent } from './features/restaurant/restaurant-bill-maker.component';
import { BusyDashboardComponent } from './features/busy/busy-dashboard.component';
import { BusyMastersComponent } from './features/busy/busy-masters.component';
import { BusyVouchersComponent } from './features/busy/busy-vouchers.component';
import { BusyReportsComponent } from './features/busy/busy-reports.component';

export const routes: Routes = [
  {
    path: 'modules',
    component: ModuleSelectionComponent
  },
  {
    path: 'auth/login',
    component: LoginComponent
  },
  {
    path: 'auth/register-business',
    component: RegisterBusinessComponent
  },
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'shop/dashboard',
        pathMatch: 'full'
      },
      {
        path: 'shop',
        redirectTo: 'shop/dashboard',
        pathMatch: 'full'
      },
      {
        path: 'shop/dashboard',
        component: ShopDashboardComponent
      },
      {
        path: 'shop/sales',
        component: ShopSalesComponent
      },
      {
        path: 'shop/purchase',
        component: ShopPurchaseComponent
      },
      {
        path: 'shop/stock',
        component: ShopStockComponent
      },
      {
        path: 'shop/masters',
        component: ShopMastersComponent
      },
      {
        path: 'shop/reports',
        component: ShopReportsComponent
      },
      {
        path: 'shop/offers',
        component: ShopOffersComponent
      },
      {
        path: 'shop/returns',
        component: ShopReturnsComponent
      },
      {
        path: 'restaurant',
        redirectTo: 'restaurant/tables',
        pathMatch: 'full'
      },
      {
        path: 'restaurant/tables',
        component: RestaurantTablesComponent
      },
      {
        path: 'restaurant/pos',
        component: RestaurantPosComponent
      },
      {
        path: 'restaurant/kitchen',
        component: RestaurantKitchenComponent
      },
      {
        path: 'restaurant/menu',
        component: RestaurantMenuComponent
      },
      {
        path: 'restaurant/reports',
        component: RestaurantReportsComponent
      },
      {
        path: 'restaurant/bill-maker',
        component: RestaurantBillMakerComponent
      },
      {
        path: 'busy',
        redirectTo: 'busy/dashboard',
        pathMatch: 'full'
      },
      {
        path: 'busy/dashboard',
        component: BusyDashboardComponent
      },
      {
        path: 'busy/masters',
        component: BusyMastersComponent
      },
      {
        path: 'busy/vouchers',
        component: BusyVouchersComponent
      },
      {
        path: 'busy/reports',
        component: BusyReportsComponent
      },
      {
        path: 'cloth-hub',
        redirectTo: 'cloth-hub/dashboard',
        pathMatch: 'full'
      },
      {
        path: 'cloth-hub/dashboard',
        component: ClothDashboardComponent
      },
      {
        path: 'cloth-hub/masters/products',
        component: ClothProductsComponent
      },
      {
        path: 'cloth-hub/masters/all',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/masters/brands',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/masters/categories',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/masters/sizes',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/masters/colours',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/masters/designs',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/masters/barcodes',
        component: ClothMastersHubComponent
      },
      {
        path: 'cloth-hub/inventory/stock',
        component: ClothInventoryStockComponent
      },
      {
        path: 'cloth-hub/inventory/by-size',
        component: ClothInventoryStockComponent
      },
      {
        path: 'cloth-hub/inventory/by-colour',
        component: ClothInventoryStockComponent
      },
      {
        path: 'cloth-hub/inventory/box-pack',
        component: ClothBoxPackComponent
      },
      {
        path: 'cloth-hub/inventory/adjustments',
        component: ClothStockAdjustmentComponent
      },
      {
        path: 'cloth-hub/purchase/suppliers',
        component: ClothSuppliersComponent
      },
      {
        path: 'cloth-hub/purchase/entry',
        component: ClothPurchaseEntryComponent
      },
      {
        path: 'cloth-hub/purchase/returns',
        component: ClothPurchaseReturnsComponent
      },
      {
        path: 'cloth-hub/sales/pos',
        component: ClothPosComponent
      },
      {
        path: 'cloth-hub/sales/invoices',
        component: ClothSalesInvoicesComponent
      },
      {
        path: 'cloth-hub/sales/returns',
        component: ClothSalesReturnsComponent
      },
      {
        path: 'cloth-hub/reports',
        redirectTo: 'cloth-hub/reports/sales',
        pathMatch: 'full'
      },
      {
        path: 'cloth-hub/reports/sales',
        component: ClothReportsComponent
      },
      {
        path: 'cloth-hub/customers',
        component: ClothCustomersComponent
      },
      {
        path: 'cloth-hub/expenses',
        component: ClothExpensesComponent
      },
      {
        path: 'cloth-hub/settings',
        component: ClothSettingsComponent
      },
      {
        path: 'dashboard',
        component: DashboardComponent
      },
      {
        path: 'inventory',
        redirectTo: 'inventory/products',
        pathMatch: 'full'
      },
      {
        path: 'inventory/products',
        component: ProductsListComponent
      },
      {
        path: 'inventory/stock',
        component: StockManagementComponent
      },
      {
        path: 'sales',
        redirectTo: 'sales/invoices',
        pathMatch: 'full'
      },
      {
        path: 'sales/invoices',
        component: SalesInvoicesListComponent
      },
      {
        path: 'sales/create',
        component: CreateInvoiceComponent
      },
      {
        path: 'sales/customers',
        component: CustomersListComponent
      },
      {
        path: 'purchases',
        redirectTo: 'purchases/orders',
        pathMatch: 'full'
      },
      {
        path: 'purchases/orders',
        component: PurchaseOrdersListComponent
      },
      {
        path: 'purchases/bills',
        component: PurchaseBillsListComponent
      },
      {
        path: 'purchases/suppliers',
        component: SuppliersListComponent
      },
      {
        path: 'ai-assistant',
        redirectTo: 'ai-assistant/smart-purchase',
        pathMatch: 'full'
      },
      {
        path: 'ai-assistant/smart-purchase',
        component: SmartPurchaseAssistantComponent
      },
      {
        path: 'accounts',
        redirectTo: 'accounts/chart',
        pathMatch: 'full'
      },
      {
        path: 'accounts/chart',
        component: ChartOfAccountsComponent
      },
      {
        path: 'accounts/journals',
        component: JournalEntriesComponent
      },
      {
        path: 'accounts/reports',
        component: FinancialReportsComponent
      },
      {
        path: 'settings',
        redirectTo: 'settings/users',
        pathMatch: 'full'
      },
      {
        path: 'settings/users',
        component: UsersListComponent
      },
      {
        path: 'settings/roles',
        component: RolesListComponent
      },
      {
        path: 'settings/business',
        component: BusinessProfileComponent
      },
      {
        path: 'settings/audit-logs',
        component: AuditLogsListComponent
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
