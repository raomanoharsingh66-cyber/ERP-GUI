import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface InsightSummaryKpis {
  criticalStockCount: number;
  lowStockCount: number;
  healthyStockCount: number;
  overstockedCount: number;
  increasingDemandCount: number;
  decreasingDemandCount: number;
  costIncreasingCount: number;
  delayedSuppliersCount: number;
  recommendedPurchasesCount: number;
}

export interface WarehouseStockBreakdown {
  warehouseId: string;
  warehouseName: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
}

export interface RecommendationExplanation {
  formulaUsed: string;
  expectedDemandFormula: string;
  safetyStockFormula: string;
  availableStockValue: number;
  incomingStockValue: number;
  netShortage: number;
  historicalPeriodEvaluated: string;
  assumptions: string[];
  dataPointsConsidered: string[];
  recommendedAction: string;
  dataQualityNote: string;
}

export interface SmartReorderRecommendation {
  productId: string;
  productName: string;
  sku: string;
  categoryName: string;
  unitOfMeasure: string;

  currentStock: number;
  reservedStock: number;
  availableStock: number;
  reorderLevel: number;
  maxStockLevel: number;
  safetyStock: number;
  stockHealthStatus: 'Critical' | 'Low' | 'Healthy' | 'Overstocked';

  averageDailySales: number;
  averageMonthlySales: number;
  recent30DaysSales: number;
  previous30DaysSales: number;
  salesTrendPercentage: number;
  pendingSalesOrdersQty: number;

  supplierLeadTimeDays: number;
  expectedDemandDuringLeadTime: number;
  incomingStock: number;
  recommendedPurchaseQuantity: number;
  estimatedDaysUntilStockout: number;

  preferredSupplierId?: string;
  preferredSupplierName: string;
  preferredSupplierCode: string;
  lastPurchasePrice: number;
  averageHistoricalPrice: number;
  currentSupplierPrice: number;
  priceChangePercentage: number;

  aiRecommendation: string;
  reasonForRecommendation: string;
  dataQuality: 'High' | 'Limited' | 'Insufficient';
  hasSufficientData: boolean;

  warehouseStocks: WarehouseStockBreakdown[];
  explanationDetails: RecommendationExplanation;
}

export interface DemandTrend {
  productId: string;
  productName: string;
  sku: string;
  categoryName: string;
  unitOfMeasure: string;

  last7DaysQty: number;
  last30DaysQty: number;
  previous30DaysQty: number;
  last90DaysQty: number;
  last6MonthsQty: number;
  previousYearQty: number;

  growthRate30DaysPercentage: number;
  trendDirection: 'Increasing' | 'Decreasing' | 'Stable' | 'Spike' | 'Drop';
  trendDescription: string;
  salesVelocityPerDay: number;
  isSpike: boolean;
  isDrop: boolean;
  dataQuality: string;
}

export interface SupplierPerformance {
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  paymentTermsDays: number;
  outstandingPayable: number;

  totalPurchaseOrdersCount: number;
  totalPurchaseVolumeQty: number;
  totalSpendAmount: number;
  averageOrderValue: number;

  averageDeliveryDays: number;
  agreedLeadTimeDays: number;
  onTimeDeliveryPercentage: number;
  hasLongDeliveryTimes: boolean;

  totalReceivedQty: number;
  totalRejectedQty: number;
  rejectionPercentage: number;
  qualityIssuesCount: number;
  recentQualityNotes: string[];

  averagePurchasePrice: number;
  priceConsistency: string;
  performanceSummary: string;
  dataQuality: string;
}

export interface CostTrendProduct {
  productId: string;
  productName: string;
  sku: string;
  currentPurchasePrice: number;
  previousPurchasePrice: number;
  historicalAveragePrice: number;
  priceIncreasePercentage: number;
  lastPurchaseDate?: string;
  preferredSupplierName: string;
  costAssessment: string;
}

export interface SmartPurchaseDashboard {
  summaryKpis: InsightSummaryKpis;
  reorderRecommendations: SmartReorderRecommendation[];
  demandTrends: DemandTrend[];
  supplierPerformances: SupplierPerformance[];
  costTrendProducts: CostTrendProduct[];
  estimatedTotalReorderCost: number;
  generatedAt: string;
}

export interface QuotationAnalysisRequest {
  productId?: string;
  productName: string;
  supplierId?: string;
  supplierName: string;
  quotedQuantity: number;
  quotedUnitPrice: number;
  discountPercentage: number;
  taxPercentage: number;
  deliveryLocation: string;
  quotedLeadTimeDays: number;
  paymentTerms: string;
  validityDays: number;
  brand?: string;
  productCategory?: string;
}

export interface QuotationSupplierComparison {
  supplierId: string;
  supplierName: string;
  lastPriceGiven: number;
  averagePriceGiven: number;
  averageLeadTimeDays: number;
  onTimeDeliveryRate: number;
  lastOrderDate?: string;
}

export interface QuotationAnalysisResult {
  productId?: string;
  productName: string;
  supplierName: string;

  quotedGrossPrice: number;
  discountAmount: number;
  quotedNetUnitPrice: number;
  taxAmount: number;
  totalEstimatedCost: number;

  historicalAveragePrice: number;
  lastPurchasePrice: number;
  lowestHistoricalPrice: number;
  priceVariancePercentage: number;

  priceAssessment: string;
  leadTimeAssessment: string;
  paymentTermsAssessment: string;
  overallAssessment: string;
  aiExplanation: string;

  keyFlags: string[];
  alternativeSuppliers: QuotationSupplierComparison[];
  dataQuality: string;
}

export interface AiChatRequest {
  question: string;
  productId?: string;
  moduleContext?: string;
}

export interface AiChatResponse {
  answer: string;
  suggestedFollowups: string[];
  referencedProducts: SmartReorderRecommendation[];
  dataQuality: string;
  timestamp: string;
}

@Injectable({
  providedIn: 'root'
})
export class AiAssistantService {
  private api = inject(ApiService);

  getDashboard(): Observable<ApiResponse<SmartPurchaseDashboard>> {
    return this.api.get<SmartPurchaseDashboard>('ai-assistant/dashboard');
  }

  getReorders(): Observable<ApiResponse<SmartReorderRecommendation[]>> {
    return this.api.get<SmartReorderRecommendation[]>('ai-assistant/reorders');
  }

  getDemandTrends(): Observable<ApiResponse<DemandTrend[]>> {
    return this.api.get<DemandTrend[]>('ai-assistant/demand-trends');
  }

  getSupplierPerformances(): Observable<ApiResponse<SupplierPerformance[]>> {
    return this.api.get<SupplierPerformance[]>('ai-assistant/suppliers');
  }

  analyzeQuotation(request: QuotationAnalysisRequest): Observable<ApiResponse<QuotationAnalysisResult>> {
    return this.api.post<QuotationAnalysisResult>('ai-assistant/analyze-quotation', request);
  }

  askChat(request: AiChatRequest): Observable<ApiResponse<AiChatResponse>> {
    return this.api.post<AiChatResponse>('ai-assistant/chat', request);
  }
}
