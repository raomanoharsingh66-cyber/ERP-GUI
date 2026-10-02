import { Injectable, inject, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Observable, filter } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface AiSupportContext {
  module: string;
  page: string;
  route: string;
  recordId?: string;
  recordType?: string;
  workflowStep?: string;
  field?: string;
  selectedProductId?: string;
  selectedProductName?: string;
  selectedCustomerId?: string;
  selectedCustomerName?: string;
  selectedSupplierId?: string;
  selectedSupplierName?: string;
  selectedWarehouseId?: string;
  selectedWarehouseName?: string;
  requestedQuantity?: number;
  formState?: Record<string, string>;
  formData?: Record<string, any>;
  lastApiError?: string;
  errorMessage?: string;
  errorCode?: string;
  httpStatus?: number;
}

export interface AiActionPreviewItem {
  field: string;
  value: string;
}

export interface AiProposedAction {
  actionId: string;
  actionType: string;
  title: string;
  description: string;
  riskLevel: 'Low' | 'RequiresConfirmation' | 'High';
  reason: string;
  previewTable: AiActionPreviewItem[];
  payload: Record<string, string>;
  requiredPermission: string;
  userHasPermission: boolean;
}

export interface WorkflowActionOption {
  title: string;
  actionCode: string;
  description: string;
  targetRoute?: string;
  requiredPermission: string;
  canExecute: boolean;
}

export interface WorkflowGuidance {
  module: string;
  currentStage: string;
  currentStageDescription: string;
  completedStages: string[];
  nextStage?: string;
  nextStageDescription?: string;
  allowedNextActions: WorkflowActionOption[];
  isBlocked: boolean;
  blockReason?: string;
  prerequisites: string[];
}

export interface RootCauseAnalysis {
  issueSummary: string;
  rootCauseCategory: string;
  detail: string;
  requiredPermission?: string;
  missingPrerequisite?: string;
  recommendedResolution: string;
  canAutoFix: boolean;
}

export interface AiChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  proposedAction?: AiProposedAction | null;
  workflowGuidance?: WorkflowGuidance | null;
  rootCause?: RootCauseAnalysis | null;
  stepByStepGuide?: string[];
  suggestedPrompts?: string[];
}

export interface AiSupportChatRequest {
  sessionId: string;
  message: string;
  context?: AiSupportContext;
  history: Array<{ role: string; content: string }>;
}

export interface AiSupportChatResponse {
  sessionId: string;
  answer: string;
  suggestedPrompts: string[];
  proposedAction?: AiProposedAction;
  workflowGuidance?: WorkflowGuidance;
  rootCause?: RootCauseAnalysis;
  stepByStepGuide?: string[];
  timestamp: string;
}

export interface AiAnalyzeErrorRequest {
  errorMessage: string;
  errorCode?: string;
  httpStatus?: number;
  context?: AiSupportContext;
}

export interface AiAnalyzeErrorResponse {
  simpleExplanation: string;
  whyItHappened: string;
  howToFix: string;
  rootCause?: RootCauseAnalysis;
  actionButtons: Array<{ label: string; actionType: string; targetRoute?: string; params?: Record<string, string> }>;
  proposedAction?: AiProposedAction;
}

export interface AiExecuteActionRequest {
  sessionId: string;
  actionId: string;
  actionType: string;
  payload: Record<string, string>;
  userConfirmed: boolean;
}

export interface AiExecuteActionResponse {
  success: boolean;
  message: string;
  actionType: string;
  redirectRoute?: string;
  recordId?: string;
  auditLogId: number;
  failedDetails?: string;
}

export interface AiKnowledgeItem {
  module: string;
  topic: string;
  question: string;
  answer: string;
  workflow?: string;
  stepByStepGuide: string[];
  commonErrors: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AiSupportService {
  private api = inject(ApiService);
  private router = inject(Router);

  // State signals
  isOpen = signal<boolean>(false);
  isBusy = signal<boolean>(false);
  activeContext = signal<AiSupportContext>({
    module: 'Dashboard',
    page: 'Executive Overview',
    route: '/dashboard'
  });
  messages = signal<AiChatMessage[]>([]);
  sessionId = 'session_' + Math.random().toString(36).substring(2, 11);

  constructor() {
    this.initRouterTracking();
    this.initDefaultGreeting();
  }

  private initRouterTracking(): void {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects || event.url;
      this.resolveContextFromRoute(url);
    });
  }

  private resolveContextFromRoute(route: string): void {
    let module = 'General';
    let page = 'Workspace';

    if (route.startsWith('/dashboard')) {
      module = 'Dashboard';
      page = 'Executive Overview';
    } else if (route.startsWith('/sales/create')) {
      module = 'Sales';
      page = 'Create Sales Invoice';
    } else if (route.startsWith('/sales/invoices')) {
      module = 'Sales';
      page = 'Sales Invoices & Billing';
    } else if (route.startsWith('/sales/customers')) {
      module = 'Sales';
      page = 'Customer Directory';
    } else if (route.startsWith('/purchases/orders')) {
      module = 'Purchases';
      page = 'Purchase Orders & GRN';
    } else if (route.startsWith('/purchases/bills')) {
      module = 'Purchases';
      page = 'Vendor Bills & AP';
    } else if (route.startsWith('/purchases/suppliers')) {
      module = 'Purchases';
      page = 'Vendor Profiles';
    } else if (route.startsWith('/inventory/products')) {
      module = 'Inventory';
      page = 'Product Catalog & SKUs';
    } else if (route.startsWith('/inventory/stock')) {
      module = 'Inventory';
      page = 'Warehouse Stock Balances';
    } else if (route.startsWith('/accounts/chart')) {
      module = 'Accounting';
      page = 'Chart of Accounts';
    } else if (route.startsWith('/accounts/journals')) {
      module = 'Accounting';
      page = 'General Ledger Journals';
    } else if (route.startsWith('/accounts/reports')) {
      module = 'Accounting';
      page = 'Financial Reports';
    } else if (route.startsWith('/settings/roles')) {
      module = 'Settings';
      page = 'Roles & RBAC Permissions';
    } else if (route.startsWith('/settings/users')) {
      module = 'Settings';
      page = 'User Accounts';
    } else if (route.startsWith('/ai-assistant')) {
      module = 'AI Assistant';
      page = 'Smart Purchase Assistant';
    }

    this.activeContext.update(ctx => ({
      ...ctx,
      module,
      page,
      route
    }));
  }

  private initDefaultGreeting(): void {
    this.messages.set([
      {
        role: 'assistant',
        content: `👋 Hi! I am **BizFlow AI**, your intelligent ERP Guided Support & Troubleshooting Copilot.\n\nI monitor your active page, form inputs, and workflow stages in real time to help you get unstuck, explain errors, and safely resolve issues.`,
        timestamp: new Date(),
        suggestedPrompts: [
          'What should I do next?',
          'Why is this blocked?',
          'How do I create a sales invoice?',
          'How do I receive a GRN?'
        ]
      }
    ]);
  }

  updateContext(partial: Partial<AiSupportContext>): void {
    this.activeContext.update(ctx => ({
      ...ctx,
      ...partial
    }));
  }

  openDrawer(
    contextOrQuestion?: string | Partial<AiSupportContext>,
    errorContext?: { message: string; status?: number; code?: string },
    initialQuestion?: string
  ): void {
    this.isOpen.set(true);

    if (typeof contextOrQuestion === 'object' && contextOrQuestion !== null) {
      this.updateContext(contextOrQuestion);
    }

    if (errorContext) {
      this.updateContext({
        errorMessage: errorContext.message,
        httpStatus: errorContext.status,
        errorCode: errorContext.code,
        lastApiError: errorContext.message
      });

      this.analyzeError(errorContext.message, errorContext.code, errorContext.status).subscribe();
    } else if (typeof contextOrQuestion === 'string') {
      this.sendMessage(contextOrQuestion);
    } else if (initialQuestion) {
      this.sendMessage(initialQuestion);
    }
  }

  closeDrawer(): void {
    this.isOpen.set(false);
  }

  toggleDrawer(): void {
    this.isOpen.update(open => !open);
  }

  sendMessage(userText: string): void {
    const text = userText.trim();
    if (!text || this.isBusy()) return;

    // Append user message
    this.messages.update(msgs => [
      ...msgs,
      {
        role: 'user',
        content: text,
        timestamp: new Date()
      }
    ]);

    this.isBusy.set(true);

    const historyPayload = this.messages()
      .slice(-6)
      .map(m => ({ role: m.role, content: m.content }));

    const req: AiSupportChatRequest = {
      sessionId: this.sessionId,
      message: text,
      context: this.activeContext(),
      history: historyPayload
    };

    this.api.post<AiSupportChatResponse>('ai/support/chat', req).subscribe({
      next: (res) => {
        this.isBusy.set(false);
        const data = res.data;
        if (data) {
          this.messages.update(msgs => [
            ...msgs,
            {
              role: 'assistant',
              content: data.answer,
              timestamp: new Date(),
              suggestedPrompts: data.suggestedPrompts,
              proposedAction: data.proposedAction,
              workflowGuidance: data.workflowGuidance,
              rootCause: data.rootCause,
              stepByStepGuide: data.stepByStepGuide
            }
          ]);
        }
      },
      error: (err) => {
        this.isBusy.set(false);
        this.messages.update(msgs => [
          ...msgs,
          {
            role: 'assistant',
            content: `⚠️ Could not reach AI Copilot backend: ${err.error?.message || err.message}`,
            timestamp: new Date()
          }
        ]);
      }
    });
  }

  analyzeError(errorMessage: string, errorCode?: string, httpStatus?: number): Observable<ApiResponse<AiAnalyzeErrorResponse>> {
    this.isBusy.set(true);
    const req: AiAnalyzeErrorRequest = {
      errorMessage,
      errorCode,
      httpStatus,
      context: this.activeContext()
    };

    const obs = this.api.post<AiAnalyzeErrorResponse>('ai/support/analyze-error', req);
    obs.subscribe({
      next: (res) => {
        this.isBusy.set(false);
        const data = res.data;
        if (data) {
          const content = `### 🛠 Error Analysis\n\n**${data.simpleExplanation}**\n\n* **Why it happened:** ${data.whyItHappened}\n* **How to fix it:** ${data.howToFix}`;
          this.messages.update(msgs => [
            ...msgs,
            {
              role: 'assistant',
              content,
              timestamp: new Date(),
              rootCause: data.rootCause,
              proposedAction: data.proposedAction,
              suggestedPrompts: ['What should I do next?', 'Can you fix this for me?']
            }
          ]);
        }
      },
      error: () => {
        this.isBusy.set(false);
      }
    });

    return obs;
  }

  getNextAction(): Observable<ApiResponse<WorkflowGuidance>> {
    this.isBusy.set(true);
    const obs = this.api.post<WorkflowGuidance>('ai/support/next-action', this.activeContext());
    obs.subscribe({
      next: (res) => {
        this.isBusy.set(false);
        const data = res.data;
        if (data) {
          let content = `### ⚡ Current Stage: ${data.currentStage}\n\n${data.currentStageDescription}\n\n**Next Recommended Step:** ${data.nextStage}\n${data.nextStageDescription}`;
          if (data.isBlocked) {
            content += `\n\n> ⚠️ **Blocked:** ${data.blockReason}`;
          }

          this.messages.update(msgs => [
            ...msgs,
            {
              role: 'assistant',
              content,
              timestamp: new Date(),
              workflowGuidance: data,
              suggestedPrompts: ['How do I fix this?', 'Can you fix this for me?']
            }
          ]);
        }
      },
      error: () => this.isBusy.set(false)
    });
    return obs;
  }

  executeAction(action: AiProposedAction): Observable<ApiResponse<AiExecuteActionResponse>> {
    this.isBusy.set(true);
    const req: AiExecuteActionRequest = {
      sessionId: this.sessionId,
      actionId: action.actionId,
      actionType: action.actionType,
      payload: action.payload,
      userConfirmed: true
    };

    const obs = this.api.post<AiExecuteActionResponse>('ai/support/execute-action', req);
    obs.subscribe({
      next: (res) => {
        this.isBusy.set(false);
        const data = res.data;
        if (data) {
          this.messages.update(msgs => [
            ...msgs,
            {
              role: 'assistant',
              content: `✅ **Action Executed Successfully!**\n\n${data.message}\n\n*Audit Trail Entry ID: #${data.auditLogId} recorded.*`,
              timestamp: new Date(),
              suggestedPrompts: ['What should I do next?']
            }
          ]);

          if (data.redirectRoute) {
            this.router.navigateByUrl(data.redirectRoute);
          }
        }
      },
      error: (err) => {
        this.isBusy.set(false);
        this.messages.update(msgs => [
          ...msgs,
          {
            role: 'assistant',
            content: `❌ **Action Execution Rejected:**\n\n${err.error?.message || err.message}\n\nPlease check permissions or validation rules and retry.`,
            timestamp: new Date()
          }
        ]);
      }
    });

    return obs;
  }
}
