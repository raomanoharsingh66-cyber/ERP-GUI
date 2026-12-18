import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class BusyAccountingService {
  private api = inject(ApiService);
  private readonly COMP_KEY = 'busy_company_id';
  private readonly FY_KEY = 'busy_fy_id';

  activeCompanyId = signal<string>(localStorage.getItem(this.COMP_KEY) || '');
  activeFyId = signal<string>(localStorage.getItem(this.FY_KEY) || '');

  setContext(companyId: string, fyId: string): void {
    this.activeCompanyId.set(companyId);
    this.activeFyId.set(fyId);
    localStorage.setItem(this.COMP_KEY, companyId);
    localStorage.setItem(this.FY_KEY, fyId);
  }

  getCompanies(): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/companies');
  }

  createCompany(dto: any): Observable<ApiResponse<any>> {
    return this.api.post<any>('busy/companies', dto);
  }

  getFinancialYears(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>(`busy/companies/${companyId}/financial-years`);
  }

  getAccountGroups(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/account-groups', { companyId });
  }

  createAccountGroup(dto: any): Observable<ApiResponse<any>> {
    return this.api.post<any>('busy/account-groups', dto);
  }

  getLedgers(companyId: string, financialYearId: string, search?: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/ledgers', { companyId, financialYearId, search });
  }

  createLedger(dto: any): Observable<ApiResponse<any>> {
    return this.api.post<any>('busy/ledgers', dto);
  }

  updateLedger(ledgerId: string, dto: any): Observable<ApiResponse<any>> {
    return this.api.put<any>(`busy/ledgers/${ledgerId}`, dto);
  }

  getCostCentres(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/cost-centres', { companyId });
  }

  createCostCentre(dto: any): Observable<ApiResponse<any>> {
    return this.api.post<any>('busy/cost-centres', dto);
  }

  getItemGroups(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/item-groups', { companyId });
  }

  createItemGroup(companyId: string, name: string): Observable<ApiResponse<any>> {
    return this.api.post<any>(`busy/item-groups?companyId=${companyId}`, { companyId, costCentreName: name });
  }

  getUnits(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/units', { companyId });
  }

  getGstMasters(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/gst-masters', { companyId });
  }

  getGodowns(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/godowns', { companyId });
  }

  createGodown(companyId: string, name: string, address?: string): Observable<ApiResponse<any>> {
    return this.api.post<any>(`busy/godowns?companyId=${companyId}`, { companyId, costCentreName: name, category: address });
  }

  getItems(companyId: string, financialYearId: string, search?: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/items', { companyId, financialYearId, search });
  }

  createItem(dto: any): Observable<ApiResponse<any>> {
    return this.api.post<any>('busy/items', dto);
  }

  getVouchers(companyId: string, financialYearId: string, voucherTypeId?: number, fromDate?: string, toDate?: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/vouchers', { companyId, financialYearId, voucherTypeId, fromDate, toDate });
  }

  postVoucher(dto: any): Observable<ApiResponse<any>> {
    return this.api.post<any>('busy/vouchers', dto);
  }

  cancelVoucher(voucherId: string, companyId: string): Observable<ApiResponse<any>> {
    return this.api.post<any>(`busy/vouchers/${voucherId}/cancel?companyId=${companyId}`, {});
  }

  getDashboard(companyId: string, financialYearId: string): Observable<ApiResponse<any>> {
    return this.api.get<any>('busy/dashboard', { companyId, financialYearId });
  }

  getTrialBalance(companyId: string, financialYearId: string, asOfDate?: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/reports/trial-balance', { companyId, financialYearId, asOfDate });
  }

  getLedgerStatement(companyId: string, financialYearId: string, ledgerId: string, fromDate?: string, toDate?: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/reports/ledger-statement', { companyId, financialYearId, ledgerId, fromDate, toDate });
  }

  getGstSummary(companyId: string, financialYearId: string, fromDate?: string, toDate?: string): Observable<ApiResponse<any>> {
    return this.api.get<any>('busy/reports/gst-summary', { companyId, financialYearId, fromDate, toDate });
  }

  getAuditLogs(companyId: string): Observable<ApiResponse<any[]>> {
    return this.api.get<any[]>('busy/audit-logs', { companyId });
  }
}
