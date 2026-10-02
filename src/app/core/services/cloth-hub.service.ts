import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface ClothBrand {
  id: string;
  name: string;
  code: string;
  description?: string;
  logoUrl?: string;
  isActive: boolean;
  productCount: number;
}

export interface ClothCategory {
  id: string;
  name: string;
  code: string;
  gender: string;
  isActive: boolean;
}

export interface ClothSize {
  id: string;
  name: string;
  code: string;
  categoryType: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ClothColour {
  id: string;
  name: string;
  hexCode: string;
  paletteGroup?: string;
  isActive: boolean;
}

export interface ClothFabric {
  id: string;
  name: string;
  composition?: string;
  isActive: boolean;
}

export interface ClothProductVariant {
  id: string;
  clothProductId: string;
  sizeId: string;
  sizeName: string;
  colourId: string;
  colourName: string;
  colourHex: string;
  sku: string;
  barcode: string;
  mrp: number;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minStockLevel: number;
  isActive: boolean;
}

export interface ClothProductDetail {
  id: string;
  name: string;
  skuPrefix: string;
  description?: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  fabricId?: string;
  fabricName?: string;
  gender: string;
  designNumber?: string;
  hsnCode: string;
  gstRate: number;
  baseMrp: number;
  basePurchasePrice: number;
  baseSellingPrice: number;
  minStockLevel: number;
  totalStock: number;
  totalVariantsCount: number;
  isActive: boolean;
  variants: ClothProductVariant[];
}

export interface CreateClothProductRequest {
  name: string;
  skuPrefix: string;
  description?: string;
  brandId: string;
  categoryId: string;
  fabricId?: string;
  gender: string;
  designNumber?: string;
  hsnCode: string;
  gstRate: number;
  baseMrp: number;
  basePurchasePrice: number;
  baseSellingPrice: number;
  minStockLevel: number;
  selectedSizeIds: string[];
  selectedColourIds: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ClothHubService {
  private api = inject(ApiService);

  // Masters
  getBrands(): Observable<ApiResponse<ClothBrand[]>> {
    return this.api.get<ClothBrand[]>('clothhub/masters/brands');
  }

  createBrand(data: { name: string; code: string; description?: string }): Observable<ApiResponse<ClothBrand>> {
    return this.api.post<ClothBrand>('clothhub/masters/brands', data);
  }

  getCategories(): Observable<ApiResponse<ClothCategory[]>> {
    return this.api.get<ClothCategory[]>('clothhub/masters/categories');
  }

  createCategory(data: { name: string; code: string; gender: string }): Observable<ApiResponse<ClothCategory>> {
    return this.api.post<ClothCategory>('clothhub/masters/categories', data);
  }

  getSizes(): Observable<ApiResponse<ClothSize[]>> {
    return this.api.get<ClothSize[]>('clothhub/masters/sizes');
  }

  createSize(data: { name: string; code: string; categoryType: string; sortOrder: number }): Observable<ApiResponse<ClothSize>> {
    return this.api.post<ClothSize>('clothhub/masters/sizes', data);
  }

  getColours(): Observable<ApiResponse<ClothColour[]>> {
    return this.api.get<ClothColour[]>('clothhub/masters/colours');
  }

  createColour(data: { name: string; hexCode: string; paletteGroup?: string }): Observable<ApiResponse<ClothColour>> {
    return this.api.post<ClothColour>('clothhub/masters/colours', data);
  }

  getFabrics(): Observable<ApiResponse<ClothFabric[]>> {
    return this.api.get<ClothFabric[]>('clothhub/masters/fabrics');
  }

  createFabric(data: { name: string; composition?: string }): Observable<ApiResponse<ClothFabric>> {
    return this.api.post<ClothFabric>('clothhub/masters/fabrics', data);
  }

  // Products
  getProducts(search?: string, brandId?: string, categoryId?: string): Observable<ApiResponse<ClothProductDetail[]>> {
    let params: Record<string, string> = {};
    if (search) params['search'] = search;
    if (brandId) params['brandId'] = brandId;
    if (categoryId) params['categoryId'] = categoryId;
    return this.api.get<ClothProductDetail[]>('clothhub/products', params);
  }

  getProductById(id: string): Observable<ApiResponse<ClothProductDetail>> {
    return this.api.get<ClothProductDetail>(`clothhub/products/${id}`);
  }

  createProductWithVariants(req: CreateClothProductRequest): Observable<ApiResponse<ClothProductDetail>> {
    return this.api.post<ClothProductDetail>('clothhub/products', req);
  }

  updateVariantStock(variantId: string, newStock: number): Observable<ApiResponse<boolean>> {
    return this.api.put<boolean>(`clothhub/products/variants/${variantId}/stock`, newStock);
  }

  // --- Phase 3 Inventory Methods ---

  getStockMatrix(productId: string): Observable<ApiResponse<ClothStockMatrix>> {
    return this.api.get<ClothStockMatrix>(`clothhub/inventory/matrix/${productId}`);
  }

  getInventorySummary(): Observable<ApiResponse<ClothInventorySummary>> {
    return this.api.get<ClothInventorySummary>('clothhub/inventory/summary');
  }

  getBoxPacks(): Observable<ApiResponse<ClothBoxPack[]>> {
    return this.api.get<ClothBoxPack[]>('clothhub/inventory/box-packs');
  }

  createBoxPack(req: CreateClothBoxPackRequest): Observable<ApiResponse<ClothBoxPack>> {
    return this.api.post<ClothBoxPack>('clothhub/inventory/box-packs', req);
  }

  unpackBox(id: string, boxesToUnpack: number, remarks?: string): Observable<ApiResponse<boolean>> {
    return this.api.post<boolean>(`clothhub/inventory/box-packs/${id}/unpack`, { boxesToUnpack, remarks });
  }

  packBox(id: string, boxesToPack: number, remarks?: string): Observable<ApiResponse<boolean>> {
    return this.api.post<boolean>(`clothhub/inventory/box-packs/${id}/pack`, { boxesToPack, remarks });
  }

  getAdjustments(): Observable<ApiResponse<ClothStockAdjustment[]>> {
    return this.api.get<ClothStockAdjustment[]>('clothhub/inventory/adjustments');
  }

  createAdjustment(req: CreateClothStockAdjustmentRequest): Observable<ApiResponse<ClothStockAdjustment>> {
    return this.api.post<ClothStockAdjustment>('clothhub/inventory/adjustments', req);
  }

  getStockLedger(variantId?: string, transactionType?: string): Observable<ApiResponse<ClothStockLedger[]>> {
    const params: Record<string, string> = {};
    if (variantId) params['variantId'] = variantId;
    if (transactionType) params['transactionType'] = transactionType;
    return this.api.get<ClothStockLedger[]>('clothhub/inventory/ledger', params);
  }

  // --- Phase 4 Purchase Methods ---
  getSuppliers(): Observable<ApiResponse<ClothSupplier[]>> {
    return this.api.get<ClothSupplier[]>('clothhub/purchase/suppliers');
  }

  createSupplier(data: CreateClothSupplierRequest): Observable<ApiResponse<ClothSupplier>> {
    return this.api.post<ClothSupplier>('clothhub/purchase/suppliers', data);
  }

  getPurchaseBills(): Observable<ApiResponse<ClothPurchaseBill[]>> {
    return this.api.get<ClothPurchaseBill[]>('clothhub/purchase/bills');
  }

  getPurchaseBillById(id: string): Observable<ApiResponse<ClothPurchaseBill>> {
    return this.api.get<ClothPurchaseBill>(`clothhub/purchase/bills/${id}`);
  }

  createPurchaseBill(data: CreateClothPurchaseBillRequest): Observable<ApiResponse<ClothPurchaseBill>> {
    return this.api.post<ClothPurchaseBill>('clothhub/purchase/bills', data);
  }

  recordSupplierPayment(billId: string, data: { amount: number; paymentMode: string; referenceNumber?: string; notes?: string }): Observable<ApiResponse<boolean>> {
    return this.api.post<boolean>(`clothhub/purchase/bills/${billId}/pay`, data);
  }

  getPurchaseReturns(): Observable<ApiResponse<ClothPurchaseReturn[]>> {
    return this.api.get<ClothPurchaseReturn[]>('clothhub/purchase/returns');
  }

  createPurchaseReturn(data: CreateClothPurchaseReturnRequest): Observable<ApiResponse<ClothPurchaseReturn>> {
    return this.api.post<ClothPurchaseReturn>('clothhub/purchase/returns', data);
  }

  getPurchaseSummary(): Observable<ApiResponse<ClothPurchaseSummary>> {
    return this.api.get<ClothPurchaseSummary>('clothhub/purchase/summary');
  }

  // Phase 5 Sales & POS Methods
  lookupVariant(term: string): Observable<ApiResponse<ClothPosLookupItem>> {
    return this.api.get<ClothPosLookupItem>(`clothhub/sales/lookup?term=${encodeURIComponent(term)}`);
  }

  searchPosItems(query?: string, categoryId?: string): Observable<ApiResponse<ClothPosLookupItem[]>> {
    let url = 'clothhub/sales/pos-items';
    const params: string[] = [];
    if (query) params.push(`query=${encodeURIComponent(query)}`);
    if (categoryId) params.push(`categoryId=${categoryId}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothPosLookupItem[]>(url);
  }

  getSalesInvoices(fromDate?: string, toDate?: string, search?: string): Observable<ApiResponse<ClothSalesInvoice[]>> {
    let url = 'clothhub/sales/invoices';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (search) params.push(`search=${encodeURIComponent(search)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothSalesInvoice[]>(url);
  }

  getSalesInvoiceById(id: string): Observable<ApiResponse<ClothSalesInvoice>> {
    return this.api.get<ClothSalesInvoice>(`clothhub/sales/invoices/${id}`);
  }

  createSalesInvoice(data: CreateClothSalesInvoiceRequest): Observable<ApiResponse<ClothSalesInvoice>> {
    return this.api.post<ClothSalesInvoice>('clothhub/sales/invoices', data);
  }

  getSalesSummary(): Observable<ApiResponse<ClothSalesSummary>> {
    return this.api.get<ClothSalesSummary>('clothhub/sales/summary');
  }

  // Phase 6 Returns & Exchanges Methods
  getSalesReturns(fromDate?: string, toDate?: string, search?: string, returnType?: string): Observable<ApiResponse<ClothSalesReturn[]>> {
    let url = 'clothhub/sales/returns';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (search) params.push(`search=${encodeURIComponent(search)}`);
    if (returnType) params.push(`returnType=${encodeURIComponent(returnType)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothSalesReturn[]>(url);
  }

  getSalesReturnById(id: string): Observable<ApiResponse<ClothSalesReturn>> {
    return this.api.get<ClothSalesReturn>(`clothhub/sales/returns/${id}`);
  }

  createSalesReturnOrExchange(data: CreateClothSalesReturnRequest): Observable<ApiResponse<ClothSalesReturn>> {
    return this.api.post<ClothSalesReturn>('clothhub/sales/returns', data);
  }

  getSalesReturnSummary(): Observable<ApiResponse<ClothSalesReturnSummary>> {
    return this.api.get<ClothSalesReturnSummary>('clothhub/sales/returns/summary');
  }

  // Phase 7 Analytics, Customers & Expenses
  getDailySalesReport(fromDate?: string, toDate?: string): Observable<ApiResponse<ClothDailySalesReport>> {
    let url = 'clothhub/reports/daily-sales';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothDailySalesReport>(url);
  }

  getProfitMarginReport(fromDate?: string, toDate?: string): Observable<ApiResponse<ClothProfitMarginReport>> {
    let url = 'clothhub/reports/profit-margin';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothProfitMarginReport>(url);
  }

  getSizeColourPerformanceReport(fromDate?: string, toDate?: string): Observable<ApiResponse<ClothSizeColourPerformanceReport>> {
    let url = 'clothhub/reports/size-colour';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothSizeColourPerformanceReport>(url);
  }

  getApparelGstReport(fromDate?: string, toDate?: string): Observable<ApiResponse<ClothApparelGstReport>> {
    let url = 'clothhub/reports/gst-summary';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothApparelGstReport>(url);
  }

  // Customers
  getCustomers(search?: string): Observable<ApiResponse<ClothCustomer[]>> {
    let url = 'clothhub/customers';
    if (search) url += `?search=${encodeURIComponent(search)}`;
    return this.api.get<ClothCustomer[]>(url);
  }

  createCustomer(data: CreateClothCustomerRequest): Observable<ApiResponse<ClothCustomer>> {
    return this.api.post<ClothCustomer>('clothhub/customers', data);
  }

  settleCustomerCredit(data: SettleCustomerCreditRequest): Observable<ApiResponse<ClothCustomer>> {
    return this.api.post<ClothCustomer>('clothhub/customers/settle-credit', data);
  }

  // Expenses
  getExpenses(fromDate?: string, toDate?: string, category?: string): Observable<ApiResponse<ClothExpense[]>> {
    let url = 'clothhub/expenses';
    const params: string[] = [];
    if (fromDate) params.push(`fromDate=${encodeURIComponent(fromDate)}`);
    if (toDate) params.push(`toDate=${encodeURIComponent(toDate)}`);
    if (category) params.push(`category=${encodeURIComponent(category)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ClothExpense[]>(url);
  }

  createExpense(data: CreateClothExpenseRequest): Observable<ApiResponse<ClothExpense>> {
    return this.api.post<ClothExpense>('clothhub/expenses', data);
  }

  getExpenseSummary(): Observable<ApiResponse<ClothExpenseSummary>> {
    return this.api.get<ClothExpenseSummary>('clothhub/expenses/summary');
  }
}

// Phase 3 Inventory Models
export interface MatrixColumnSize {
  sizeId: string;
  sizeName: string;
  sizeCode: string;
  sortOrder: number;
  totalSizeStock: number;
}

export interface MatrixCellVariant {
  variantId: string;
  sizeId: string;
  sku: string;
  barcode: string;
  currentStock: number;
  minStockLevel: number;
  mrp: number;
  sellingPrice: number;
  isLowStock: boolean;
}

export interface MatrixRowColour {
  colourId: string;
  colourName: string;
  colourHex: string;
  totalColourStock: number;
  cells: MatrixCellVariant[];
}

export interface ClothStockMatrix {
  productId: string;
  productName: string;
  skuPrefix: string;
  brandName: string;
  categoryName: string;
  baseMrp: number;
  baseSellingPrice: number;
  totalStock: number;
  totalValuation: number;
  sizes: MatrixColumnSize[];
  rows: MatrixRowColour[];
}

export interface ClothBoxPackItem {
  id: string;
  clothProductVariantId: string;
  variantSku: string;
  sizeName: string;
  colourName: string;
  quantityPerBox: number;
}

export interface ClothBoxPack {
  id: string;
  clothProductId: string;
  productName: string;
  packName: string;
  packCode: string;
  barcode: string;
  piecesPerPack: number;
  costPrice: number;
  sellingPrice: number;
  mrp: number;
  currentBoxStock: number;
  totalGarmentPiecesEquivalent: number;
  assortmentDescription?: string;
  isActive: boolean;
  items: ClothBoxPackItem[];
}

export interface CreateClothBoxPackRequest {
  clothProductId: string;
  packName: string;
  packCode: string;
  barcode?: string;
  piecesPerPack: number;
  costPrice: number;
  sellingPrice: number;
  mrp: number;
  initialBoxStock: number;
  assortmentDescription?: string;
  items: { clothProductVariantId: string; quantityPerBox: number }[];
}

export interface ClothStockAdjustmentItem {
  id: string;
  clothProductVariantId: string;
  variantSku: string;
  productName: string;
  sizeName: string;
  colourName: string;
  previousStock: number;
  adjustedStock: number;
  difference: number;
  unitCost: number;
  totalValueImpact: number;
}

export interface ClothStockAdjustment {
  id: string;
  adjustmentNumber: string;
  adjustmentDate: string;
  reason: string;
  totalItemsCount: number;
  totalNetQuantityDiff: number;
  totalValueImpact: number;
  remarks?: string;
  items: ClothStockAdjustmentItem[];
}

export interface CreateClothStockAdjustmentRequest {
  reason: string;
  remarks?: string;
  items: { clothProductVariantId: string; adjustedStock: number }[];
}

export interface ClothStockLedger {
  id: string;
  clothProductVariantId: string;
  variantSku: string;
  productName: string;
  sizeName: string;
  colourName: string;
  transactionDate: string;
  transactionType: string;
  referenceNumber: string;
  quantityIn: number;
  quantityOut: number;
  runningBalance: number;
  unitCost: number;
  notes?: string;
}

export interface BrandStockShare {
  brandName: string;
  totalPieces: number;
  totalValuation: number;
}

export interface SizeStockShare {
  sizeName: string;
  totalPieces: number;
}

export interface LowStockAlert {
  variantId: string;
  productName: string;
  sku: string;
  barcode: string;
  sizeName: string;
  colourName: string;
  currentStock: number;
  minStockLevel: number;
}

export interface ClothInventorySummary {
  totalProducts: number;
  totalVariants: number;
  totalGarmentPieces: number;
  totalBoxPacks: number;
  totalInventoryValuation: number;
  lowStockItemsCount: number;
  brandBreakdown: BrandStockShare[];
  sizeBreakdown: SizeStockShare[];
  lowStockAlerts: LowStockAlert[];
}

// Phase 4 Purchase Models
export interface ClothSupplier {
  id: string;
  supplierName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  paymentTerms: string;
  creditLimit: number;
  currentPayableBalance: number;
  isActive: boolean;
  billsCount: number;
}

export interface CreateClothSupplierRequest {
  supplierName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  paymentTerms: string;
  creditLimit: number;
}

export interface ClothPurchaseBillItem {
  id: string;
  itemType: string;
  clothProductVariantId?: string;
  variantSku?: string;
  sizeName?: string;
  colourName?: string;
  clothBoxPackId?: string;
  boxPackCode?: string;
  itemDescription: string;
  quantity: number;
  unitRate: number;
  gstRate: number;
  gstAmount: number;
  discountAmount: number;
  lineTotal: number;
}

export interface ClothPurchaseBill {
  id: string;
  clothSupplierId: string;
  supplierName: string;
  supplierGstin?: string;
  billNumber: string;
  supplierInvoiceNumber: string;
  billDate: string;
  dueDate?: string;
  subTotal: number;
  taxAmount: number;
  discountAmount: number;
  roundOff: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: string;
  inwardStatus: string;
  notes?: string;
  totalPieces: number;
  items: ClothPurchaseBillItem[];
}

export interface CreateClothPurchaseBillItemRequest {
  itemType: string;
  clothProductVariantId?: string;
  clothBoxPackId?: string;
  itemDescription: string;
  quantity: number;
  unitRate: number;
  gstRate: number;
  discountAmount: number;
}

export interface CreateClothPurchaseBillRequest {
  clothSupplierId: string;
  supplierInvoiceNumber: string;
  billDate: string;
  dueDate?: string;
  inwardStatus: string;
  discountAmount: number;
  paidAmount: number;
  notes?: string;
  items: CreateClothPurchaseBillItemRequest[];
}

export interface ClothPurchaseReturnItem {
  id: string;
  clothProductVariantId?: string;
  variantSku?: string;
  clothBoxPackId?: string;
  boxPackCode?: string;
  itemDescription: string;
  quantity: number;
  unitRate: number;
  totalAmount: number;
}

export interface ClothPurchaseReturn {
  id: string;
  clothSupplierId: string;
  supplierName: string;
  clothPurchaseBillId?: string;
  billNumber?: string;
  debitNoteNumber: string;
  returnDate: string;
  totalQuantity: number;
  totalReturnAmount: number;
  reason: string;
  remarks?: string;
  items: ClothPurchaseReturnItem[];
}

export interface CreateClothPurchaseReturnRequest {
  clothSupplierId: string;
  clothPurchaseBillId?: string;
  reason: string;
  remarks?: string;
  items: {
    clothProductVariantId?: string;
    clothBoxPackId?: string;
    itemDescription: string;
    quantity: number;
    unitRate: number;
  }[];
}

export interface ClothPurchaseSummary {
  totalPurchasesValue: number;
  totalPaidAmount: number;
  totalOutstandingPayable: number;
  totalBillsCount: number;
  totalSuppliersCount: number;
  pendingBillsCount: number;
}

// Phase 5 Sales & POS Models
export interface ClothPosLookupItem {
  variantId: string;
  productId: string;
  productName: string;
  brandName: string;
  categoryName: string;
  sku: string;
  barcode: string;
  sizeName: string;
  colourName: string;
  colourHex: string;
  mrp: number;
  sellingPrice: number;
  currentStock: number;
  gstRate: number;
}

export interface ClothSalesInvoiceItem {
  id: string;
  clothProductVariantId: string;
  itemDescription: string;
  sku: string;
  barcode: string;
  sizeName: string;
  colourName: string;
  quantity: number;
  mrp: number;
  unitSellingPrice: number;
  discountAmount: number;
  gstRate: number;
  gstAmount: number;
  lineTotal: number;
  isExchangedOrReturned: boolean;
}

export interface ClothSalesInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  customerPhone?: string;
  customerGstin?: string;
  subTotal: number;
  taxAmount: number;
  discountAmount: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  changeReturned: number;
  paymentMode: string;
  paymentBreakdownJson?: string;
  status: string;
  cashierName?: string;
  notes?: string;
  totalPieces: number;
  items: ClothSalesInvoiceItem[];
}

export interface CreateClothSalesInvoiceItemRequest {
  clothProductVariantId: string;
  quantity: number;
  discountAmount: number;
}

export interface CreateClothSalesInvoiceRequest {
  customerName: string;
  customerPhone?: string;
  customerGstin?: string;
  discountAmount: number;
  paidAmount: number;
  paymentMode: string;
  paymentBreakdownJson?: string;
  notes?: string;
  items: CreateClothSalesInvoiceItemRequest[];
}

export interface ClothSalesSummary {
  todaySalesTotal: number;
  todayBillsCount: number;
  todayGarmentsSold: number;
  totalSalesValue: number;
  totalInvoicesCount: number;
  cashSalesTotal: number;
  digitalSalesTotal: number;
  creditSalesTotal: number;
}

// Phase 6 Returns & Exchanges Models
export interface ClothSalesReturnItem {
  id: string;
  itemAction: string; // "Return" or "Replacement"
  clothProductVariantId: string;
  itemDescription: string;
  sku: string;
  barcode: string;
  sizeName: string;
  colourName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  condition: string;
}

export interface ClothSalesReturn {
  id: string;
  returnNumber: string;
  returnDate: string;
  clothSalesInvoiceId?: string;
  originalInvoiceNumber?: string;
  customerName: string;
  customerPhone?: string;
  returnType: string; // "Exchange" or "Return"
  totalReturnAmount: number;
  totalExchangeAmount: number;
  netDifference: number;
  settlementMode: string;
  creditNoteNumber?: string;
  reason: string;
  remarks?: string;
  handledBy?: string;
  items: ClothSalesReturnItem[];
}

export interface CreateClothReturnItemInput {
  clothProductVariantId: string;
  quantity: number;
  unitPrice: number;
  condition: string;
}

export interface CreateClothSalesReturnRequest {
  clothSalesInvoiceId?: string;
  originalInvoiceNumber?: string;
  customerName: string;
  customerPhone?: string;
  returnType: string;
  reason: string;
  remarks?: string;
  settlementMode: string;
  returnItems: CreateClothReturnItemInput[];
  exchangeItems: CreateClothReturnItemInput[];
}

export interface ClothSalesReturnSummary {
  totalReturnsCount: number;
  totalExchangesCount: number;
  totalReturnedAmount: number;
  totalCreditNotesIssued: number;
  todayReturnsCount: number;
  todayExchangesCount: number;
}

// Phase 7 Analytics & Reports Models
export interface ClothDailySalesDay {
  date: string;
  dateFormatted: string;
  billsCount: number;
  garmentsSoldCount: number;
  grossSales: number;
  discountGiven: number;
  taxCollected: number;
  returnsDeducted: number;
  netSales: number;
  cashAmount: number;
  digitalAmount: number;
  creditAmount: number;
}

export interface ClothDailySalesReport {
  fromDate: string;
  toDate: string;
  totalNetSales: number;
  totalBillsCount: number;
  totalGarmentsSold: number;
  totalCashCollections: number;
  totalDigitalCollections: number;
  totalCreditSales: number;
  averageBasketValue: number;
  dailyBreakdown: ClothDailySalesDay[];
}

export interface ClothProfitMarginItem {
  variantId: string;
  productName: string;
  brandName: string;
  categoryName: string;
  sku: string;
  sizeName: string;
  colourName: string;
  quantitySold: number;
  sellingRevenue: number;
  estimatedCostOfGoodsSold: number;
  grossProfit: number;
  marginPercentage: number;
}

export interface ClothBrandProfit {
  brandName: string;
  piecesSold: number;
  revenue: number;
  grossProfit: number;
  marginPercentage: number;
}

export interface ClothProfitMarginReport {
  fromDate: string;
  toDate: string;
  totalRevenue: number;
  totalCogs: number;
  totalGrossProfit: number;
  overallMarginPercentage: number;
  brandPerformance: ClothBrandProfit[];
  topProfitableItems: ClothProfitMarginItem[];
}

export interface ClothSizePerformance {
  sizeName: string;
  piecesSold: number;
  revenue: number;
  sharePercentage: number;
  velocityStatus: string;
}

export interface ClothColourPerformance {
  colourName: string;
  colourHex: string;
  piecesSold: number;
  revenue: number;
  sharePercentage: number;
}

export interface ClothSizeColourPerformanceReport {
  totalGarmentsSold: number;
  sizeRankings: ClothSizePerformance[];
  colourRankings: ClothColourPerformance[];
}

export interface ClothGstSlabSummary {
  gstRate: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  totalTax: number;
  totalInvoiceValue: number;
  invoiceCount: number;
}

export interface ClothHsnSummary {
  hsnCode: string;
  description: string;
  uqc: string;
  totalQuantity: number;
  totalValue: number;
  taxableValue: number;
  integratedTax: number;
  centralTax: number;
  stateTax: number;
}

export interface ClothApparelGstReport {
  fromDate: string;
  toDate: string;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalGstAmount: number;
  totalGrossWithGst: number;
  slabs: ClothGstSlabSummary[];
  hsnSummaries: ClothHsnSummary[];
}

// Customers & Expenses
export interface ClothCustomer {
  id: string;
  customerName: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  gstin?: string;
  creditLimit: number;
  currentOutstanding: number;
  availableCredit: number;
  totalSpentAmount: number;
  totalVisitsCount: number;
  dateOfBirth?: string;
  anniversaryDate?: string;
  notes?: string;
  isActive: boolean;
}

export interface CreateClothCustomerRequest {
  customerName: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  gstin?: string;
  creditLimit: number;
  dateOfBirth?: string;
  anniversaryDate?: string;
  notes?: string;
}

export interface SettleCustomerCreditRequest {
  customerId: string;
  paymentAmount: number;
  paymentMode: string;
  notes?: string;
}

export interface ClothExpense {
  id: string;
  voucherNumber: string;
  expenseDate: string;
  expenseCategory: string;
  amount: number;
  paymentMode: string;
  paidTo?: string;
  notes?: string;
  approvedBy?: string;
}

export interface CreateClothExpenseRequest {
  expenseDate?: string;
  expenseCategory: string;
  amount: number;
  paymentMode: string;
  paidTo?: string;
  notes?: string;
}

export interface ClothExpenseSummary {
  todayExpenses: number;
  monthExpenses: number;
  totalExpenses: number;
  totalExpensesCount: number;
  categoryBreakdown: { [category: string]: number };
}


