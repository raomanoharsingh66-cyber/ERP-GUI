import { Component, inject, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AiSupportService, AiProposedAction } from '../../core/services/ai-support.service';

@Component({
  selector: 'app-ai-support-drawer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    @if (aiSupport.isOpen()) {
      <div class="drawer-overlay animate-fade-in" (click)="aiSupport.closeDrawer()">
        <aside class="drawer-panel glass-panel" (click)="$event.stopPropagation()">
          <!-- Top Context Strip -->
          <div class="context-strip">
            <div class="context-info">
              <span class="context-dot"></span>
              <span class="context-text">
                <strong class="text-primary">{{ aiSupport.activeContext().module }}</strong> &rsaquo; {{ aiSupport.activeContext().page }}
              </span>
              <span class="route-tag font-mono">{{ aiSupport.activeContext().route }}</span>
            </div>
            <div class="grounded-pill" title="AI responses are grounded directly in your tenant's database rules">
              <span>🟢 Live Grounded</span>
            </div>
          </div>

          <!-- Drawer Header -->
          <div class="drawer-header">
            <div class="header-left">
              <div class="ai-avatar-glow">✨</div>
              <div>
                <h3 class="drawer-title">BizFlow AI Copilot</h3>
                <span class="drawer-subtitle">Guided Support & Troubleshooting</span>
              </div>
            </div>
            <div class="header-right">
              <button (click)="aiSupport.closeDrawer()" class="close-btn" title="Close Panel">&times;</button>
            </div>
          </div>

          <!-- Fast Action Quick Chips -->
          <div class="quick-commands-bar">
            <button (click)="aiSupport.getNextAction()" class="cmd-chip cmd-lightning" title="Analyze current stage & next valid ERP step">
              ⚡ What should I do next?
            </button>
            <button (click)="aiSupport.sendMessage('Why is this transaction or button blocked?')" class="cmd-chip" title="Check business rules and missing prerequisites">
              🔍 Why is this blocked?
            </button>
            <button (click)="aiSupport.sendMessage('How do I complete this workflow?')" class="cmd-chip" title="Step-by-step guidance for this page">
              📖 Step-by-Step Guide
            </button>
          </div>

          <!-- Messages Area -->
          <div class="messages-container" #scrollArea>
            @for (msg of aiSupport.messages(); track $index) {
              <div class="chat-row" [class.user-row]="msg.role === 'user'" [class.assistant-row]="msg.role === 'assistant'">
                @if (msg.role === 'assistant') {
                  <div class="row-avatar">✨</div>
                }

                <div class="message-bubble">
                  <div class="markdown-body" [innerHTML]="formatMarkdown(msg.content)"></div>

                  <!-- Workflow Guidance Component Card -->
                  @if (msg.workflowGuidance) {
                    <div class="workflow-card glass-panel">
                      <div class="wf-header">
                        <span class="wf-icon">🧭</span>
                        <span class="wf-title">Current Workflow: {{ msg.workflowGuidance.module }}</span>
                      </div>
                      <div class="wf-stage">
                        <span class="stage-tag">Stage: {{ msg.workflowGuidance.currentStage }}</span>
                        @if (msg.workflowGuidance.isBlocked) {
                          <span class="blocked-tag">⚠️ Action Blocked</span>
                        }
                      </div>

                      @if (msg.workflowGuidance.allowedNextActions && msg.workflowGuidance.allowedNextActions.length > 0) {
                        <div class="allowed-actions-list">
                          <span class="text-xs text-muted block mb-1">Available Next Actions:</span>
                          @for (opt of msg.workflowGuidance.allowedNextActions; track opt.actionCode) {
                            <div class="action-option-item" (click)="handleWorkflowOption(opt)">
                              <div class="flex justify-between items-center">
                                <strong class="text-xs text-primary">{{ opt.title }}</strong>
                                <span class="action-arrow">&rarr;</span>
                              </div>
                              <span class="text-xs text-secondary">{{ opt.description }}</span>
                            </div>
                          }
                        </div>
                      }
                    </div>
                  }

                  <!-- Root Cause Box -->
                  @if (msg.rootCause && msg.rootCause.rootCauseCategory !== 'General') {
                    <div class="root-cause-card">
                      <div class="rc-header">
                        <span>🎯 Root-Cause Analysis:</span>
                        <span class="rc-badge">{{ msg.rootCause.rootCauseCategory }}</span>
                      </div>
                      <p class="rc-text">{{ msg.rootCause.detail }}</p>
                      @if (msg.rootCause.requiredPermission) {
                        <div class="rc-perm font-mono">
                          Required Role Permission: <strong class="text-rose">{{ msg.rootCause.requiredPermission }}</strong>
                        </div>
                      }
                    </div>
                  }

                  <!-- Action Preview Card (Sections 8, 9, 10, 11) -->
                  @if (msg.proposedAction) {
                    <div class="action-preview-card glass-panel animate-fade-in">
                      <div class="ap-header">
                        <div class="flex items-center gap-2">
                          <span class="ap-icon">🤖</span>
                          <div>
                            <span class="ap-title">{{ msg.proposedAction.title }}</span>
                            <span class="ap-subtitle">BizFlow AI proposes to execute this controlled operation</span>
                          </div>
                        </div>
                        <span class="risk-badge" [class.risk-confirm]="msg.proposedAction.riskLevel === 'RequiresConfirmation'">
                          Requires User Confirmation
                        </span>
                      </div>

                      <div class="ap-table-wrap">
                        <table class="ap-table">
                          <tbody>
                            @for (item of msg.proposedAction.previewTable; track item.field) {
                              <tr>
                                <td class="ap-field">{{ item.field }}</td>
                                <td class="ap-val font-mono">{{ item.value }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>

                      <div class="ap-reason">
                        <span class="text-xs text-muted block mb-0.5">Reason for Action:</span>
                        <span class="text-xs text-secondary">{{ msg.proposedAction.reason }}</span>
                      </div>

                      <div class="ap-actions">
                        <button
                          type="button"
                          class="btn btn-primary btn-sm w-full"
                          [disabled]="executingActionId === msg.proposedAction.actionId"
                          (click)="confirmExecute(msg.proposedAction)"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          {{ executingActionId === msg.proposedAction.actionId ? 'Validating & Executing...' : 'Confirm & Execute Action' }}
                        </button>
                      </div>
                    </div>
                  }

                  <!-- Suggested Prompts / Follow-up Chips -->
                  @if (msg.suggestedPrompts && msg.suggestedPrompts.length > 0) {
                    <div class="chips-list">
                      @for (chip of msg.suggestedPrompts; track chip) {
                        <button (click)="aiSupport.sendMessage(chip)" class="followup-chip">
                          {{ chip }}
                        </button>
                      }
                    </div>
                  }

                  <span class="msg-time">{{ msg.timestamp | date:'shortTime' }}</span>
                </div>
              </div>
            }

            @if (aiSupport.isBusy()) {
              <div class="chat-row assistant-row">
                <div class="row-avatar">✨</div>
                <div class="message-bubble typing-bubble">
                  <div class="typing-indicator">
                    <span></span><span></span><span></span>
                  </div>
                  <span class="text-xs text-muted">BizFlow AI is analyzing ERP rules & data...</span>
                </div>
              </div>
            }
          </div>

          <!-- Bottom Input Bar -->
          <div class="drawer-footer">
            <form (ngSubmit)="sendChat()" class="input-form">
              <input
                type="text"
                [(ngModel)]="chatText"
                name="userQuery"
                placeholder="Ask BizFlow AI... (e.g. 'Why can't I create this invoice?')"
                class="form-control chat-input"
                [disabled]="aiSupport.isBusy()"
                autocomplete="off"
              />
              <button type="submit" [disabled]="aiSupport.isBusy() || !chatText.trim()" class="btn btn-primary btn-icon send-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </form>
          </div>
        </aside>
      </div>
    }
  `,
  styles: [`
    .drawer-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(4px);
      z-index: 99999;
      display: flex;
      justify-content: flex-end;
    }
    .drawer-panel {
      width: 490px;
      max-width: 100vw;
      height: 100vh;
      background: #0b1120;
      border-left: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      box-shadow: -12px 0 40px rgba(0, 0, 0, 0.7);
      user-select: text;
    }

    /* Top Context Strip */
    .context-strip {
      padding: 0.5rem 1rem;
      background: rgba(15, 23, 42, 0.95);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.72rem;
    }
    .context-info {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .context-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #38bdf8;
      box-shadow: 0 0 8px #38bdf8;
    }
    .context-text {
      color: var(--text-secondary);
    }
    .route-tag {
      font-size: 0.68rem;
      background: rgba(255, 255, 255, 0.06);
      padding: 0.1rem 0.4rem;
      border-radius: 4px;
      color: #94a3b8;
    }
    .grounded-pill {
      font-size: 0.65rem;
      font-weight: 700;
      color: #34d399;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.25);
      padding: 0.15rem 0.5rem;
      border-radius: 12px;
      white-space: nowrap;
    }

    /* Drawer Header */
    .drawer-header {
      padding: 1rem 1.25rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border-subtle);
      background: rgba(30, 41, 59, 0.6);
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .ai-avatar-glow {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      box-shadow: 0 0 16px rgba(168, 85, 247, 0.4);
    }
    .drawer-title {
      font-family: var(--font-heading);
      font-size: 1.15rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0;
      line-height: 1.2;
    }
    .drawer-subtitle {
      font-size: 0.7rem;
      color: #94a3b8;
    }
    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 1.5rem;
      line-height: 1;
      cursor: pointer;
      padding: 0.25rem;
      transition: color 0.15s ease;
    }
    .close-btn:hover {
      color: #ffffff;
    }

    /* Quick Commands Bar */
    .quick-commands-bar {
      padding: 0.65rem 1rem;
      background: rgba(15, 23, 42, 0.7);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      gap: 0.4rem;
      overflow-x: auto;
      white-space: nowrap;
    }
    .cmd-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      color: #cbd5e1;
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.3rem 0.65rem;
      border-radius: 14px;
      cursor: pointer;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }
    .cmd-chip:hover {
      background: rgba(99, 102, 241, 0.2);
      border-color: #6366f1;
      color: #ffffff;
    }
    .cmd-lightning {
      background: rgba(99, 102, 241, 0.15);
      border-color: rgba(99, 102, 241, 0.35);
      color: #a5b4fc;
    }

    /* Messages Area */
    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .chat-row {
      display: flex;
      gap: 0.65rem;
      max-width: 90%;
    }
    .user-row {
      align-self: flex-end;
      flex-direction: row-reverse;
    }
    .assistant-row {
      align-self: flex-start;
      max-width: 96%;
    }
    .row-avatar {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
      box-shadow: 0 0 10px rgba(99, 102, 241, 0.4);
    }
    .message-bubble {
      padding: 0.85rem 1rem;
      border-radius: 12px;
      font-size: 0.85rem;
      line-height: 1.5;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .user-row .message-bubble {
      background: var(--primary-gradient);
      color: #ffffff;
      border-bottom-right-radius: 2px;
    }
    .assistant-row .message-bubble {
      background: #1e293b;
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-bottom-left-radius: 2px;
      width: 100%;
    }
    .msg-time {
      font-size: 0.65rem;
      color: var(--text-muted);
      align-self: flex-end;
    }

    /* Markdown styling */
    .markdown-body h3, .markdown-body h4, .markdown-body h5 {
      color: #ffffff;
      margin: 0.4rem 0 0.2rem;
      font-weight: 700;
    }
    .markdown-body strong {
      color: #ffffff;
    }
    .markdown-body ul, .markdown-body ol {
      margin: 0.35rem 0;
      padding-left: 1.25rem;
    }
    .markdown-body blockquote {
      border-left: 3px solid #6366f1;
      padding-left: 0.6rem;
      margin: 0.4rem 0;
      color: #cbd5e1;
    }

    /* Action Preview Card */
    .action-preview-card {
      margin-top: 0.65rem;
      background: linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%);
      border: 1px solid rgba(99, 102, 241, 0.4);
      border-radius: 10px;
      padding: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .ap-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .ap-title {
      font-size: 0.85rem;
      font-weight: 700;
      color: #ffffff;
      display: block;
    }
    .ap-subtitle {
      font-size: 0.68rem;
      color: #94a3b8;
    }
    .risk-badge {
      font-size: 0.62rem;
      font-weight: 700;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.3);
      color: #fbbf24;
      white-space: nowrap;
    }
    .ap-table-wrap {
      background: rgba(0, 0, 0, 0.3);
      border-radius: 6px;
      overflow: hidden;
      border: 1px solid var(--border-subtle);
    }
    .ap-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.75rem;
    }
    .ap-field {
      padding: 0.35rem 0.6rem;
      color: var(--text-muted);
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      width: 40%;
    }
    .ap-val {
      padding: 0.35rem 0.6rem;
      color: #38bdf8;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      font-weight: 600;
    }

    /* Root Cause Card */
    .root-cause-card {
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.25);
      border-radius: 8px;
      padding: 0.75rem;
      margin-top: 0.4rem;
    }
    .rc-header {
      display: flex;
      justify-content: space-between;
      font-size: 0.75rem;
      font-weight: 700;
      color: #fca5a5;
      margin-bottom: 0.35rem;
    }
    .rc-badge {
      font-size: 0.65rem;
      padding: 0.1rem 0.4rem;
      border-radius: 4px;
      background: rgba(239, 68, 68, 0.2);
    }
    .rc-text {
      font-size: 0.78rem;
      color: #fecaca;
      line-height: 1.4;
      margin: 0;
    }
    .rc-perm {
      font-size: 0.7rem;
      margin-top: 0.35rem;
      color: #e2e8f0;
    }

    /* Workflow Card */
    .workflow-card {
      background: rgba(6, 182, 212, 0.08);
      border: 1px solid rgba(6, 182, 212, 0.25);
      border-radius: 8px;
      padding: 0.75rem;
      margin-top: 0.4rem;
    }
    .wf-header {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
      font-weight: 700;
      color: #67e8f9;
      margin-bottom: 0.35rem;
    }
    .wf-stage {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
    }
    .stage-tag {
      font-size: 0.7rem;
      background: rgba(6, 182, 212, 0.15);
      color: #22d3ee;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
    }
    .blocked-tag {
      font-size: 0.7rem;
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
    }
    .action-option-item {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      padding: 0.4rem 0.6rem;
      margin-top: 0.35rem;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .action-option-item:hover {
      background: rgba(6, 182, 212, 0.15);
      border-color: #06b6d4;
    }

    /* Chips List */
    .chips-list {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      margin-top: 0.5rem;
    }
    .followup-chip {
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.25);
      color: #c7d2fe;
      padding: 0.35rem 0.7rem;
      border-radius: 6px;
      font-size: 0.75rem;
      text-align: left;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .followup-chip:hover {
      background: rgba(99, 102, 241, 0.3);
      color: #ffffff;
      border-color: #6366f1;
    }

    /* Footer Input */
    .drawer-footer {
      padding: 1rem 1.25rem;
      background: #0f172a;
      border-top: 1px solid var(--border-subtle);
    }
    .input-form {
      display: flex;
      gap: 0.5rem;
    }
    .chat-input {
      flex: 1;
      font-size: 0.825rem;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      color: #ffffff;
    }
    .send-btn {
      flex-shrink: 0;
    }

    .typing-bubble {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .typing-indicator {
      display: flex;
      gap: 4px;
    }
    .typing-indicator span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #818cf8;
      animation: bounce 1.2s infinite ease-in-out;
    }
    .typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
    .typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes bounce {
      0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
      40% { transform: scale(1); opacity: 1; }
    }
  `]
})
export class AiSupportDrawerComponent implements AfterViewChecked {
  aiSupport = inject(AiSupportService);
  private router = inject(Router);

  @ViewChild('scrollArea') scrollArea!: ElementRef;

  chatText: string = '';
  executingActionId: string | null = null;

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    if (this.scrollArea) {
      try {
        this.scrollArea.nativeElement.scrollTop = this.scrollArea.nativeElement.scrollHeight;
      } catch {}
    }
  }

  sendChat(): void {
    if (!this.chatText.trim()) return;
    const txt = this.chatText;
    this.chatText = '';
    this.aiSupport.sendMessage(txt);
  }

  confirmExecute(action: AiProposedAction): void {
    this.executingActionId = action.actionId;
    this.aiSupport.executeAction(action).subscribe({
      complete: () => {
        this.executingActionId = null;
      }
    });
  }

  handleWorkflowOption(option: any): void {
    if (option.targetRoute) {
      this.router.navigateByUrl(option.targetRoute);
      this.aiSupport.closeDrawer();
    } else {
      this.aiSupport.sendMessage(`How do I execute: ${option.title}?`);
    }
  }

  formatMarkdown(text: string): string {
    if (!text) return '';
    return text
      .replace(/### (.*?)\n/g, '<h4 style="font-weight:700; color:#ffffff; margin: 0.4rem 0 0.2rem; font-size: 0.95rem;">$1</h4>')
      .replace(/#### (.*?)\n/g, '<h5 style="font-weight:600; color:#a5b4fc; margin: 0.35rem 0 0.15rem; font-size: 0.85rem;">$1</h5>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code style="background: rgba(255,255,255,0.08); padding: 1px 4px; border-radius: 4px; font-family: monospace;">$1</code>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>')
      .replace(/> ⚠️ (.*?)(<br>|$)/g, '<div style="background: rgba(239, 68, 68, 0.1); border-left: 3px solid #ef4444; padding: 4px 8px; border-radius: 4px; color: #fca5a5; margin: 4px 0;">⚠️ $1</div>')
      .replace(/> 💡 (.*?)(<br>|$)/g, '<div style="background: rgba(99, 102, 241, 0.1); border-left: 3px solid #6366f1; padding: 4px 8px; border-radius: 4px; color: #c7d2fe; margin: 4px 0;">💡 $1</div>');
  }
}
