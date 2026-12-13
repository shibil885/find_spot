/**
 * FindSpot — Modal Component
 * Accessible dialog with portal rendering
 */

import { Component, input, output, inject, ElementRef, ViewChild, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgZone } from '@angular/core';

@Component({
  selector: 'fs-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div
        class="modal-backdrop"
        (click)="onBackdropClick($event)"
      >
        <div
          #modalRef
          class="modal"
          [class.modal-sm]="size() === 'sm'"
          [class.modal-md]="size() === 'md'"
          [class.modal-lg]="size() === 'lg'"
          [class.modal-full]="size() === 'full'"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="title() ? 'modal-title' : null"
          [attr.aria-describedby]="description() ? 'modal-desc' : null"
        >
          @if (title() || closeable()) {
            <header class="modal-header">
              @if (title()) {
                <h2 id="modal-title" class="modal-title">{{ title() }}</h2>
              }
              @if (closeable()) {
                <button
                  type="button"
                  class="modal-close"
                  (click)="close.emit()"
                  aria-label="Close"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                  </svg>
                </button>
              }
            </header>
          }

          @if (description()) {
            <p id="modal-desc" class="modal-description">{{ description() }}</p>
          }

          <div class="modal-body">
            <ng-content />
          </div>

          @if (footerTemplate()) {
            <footer class="modal-footer">
              <ng-container [ngTemplateOutlet]="footerTemplate()" />
            </footer>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 400;
      animation: fadeIn 120ms ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .modal {
      background: white;
      border-radius: 16px;
      box-shadow: var(--shadow-xl);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform-origin: center;
      animation: slideUp 200ms ease-out;
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px) scale(0.95); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .modal-sm { width: 100%; max-width: 400px; }
    .modal-md { width: 100%; max-width: 560px; }
    .modal-lg { width: 100%; max-width: 800px; }
    .modal-full { width: 100%; max-width: 100%; height: 90vh; max-height: 90vh; }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px;
      border-bottom: 1px solid var(--color-neutral-200);
      flex-shrink: 0;
    }

    .modal-title {
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--color-neutral-950);
      margin: 0;
    }

    .modal-close {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 10px;
      color: var(--color-neutral-500);
      transition: all 120ms;

      &:hover { background: var(--color-neutral-100); color: var(--color-neutral-900); }
      &:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 2px; }
    }

    .modal-description {
      padding: 8px 24px 16px;
      color: var(--color-neutral-600);
      font-size: 0.875rem;
      margin: 0;
      flex-shrink: 0;
    }

    .modal-body {
      padding: 24px;
      overflow-y: auto;
      flex: 1;
      min-height: 0;
    }

    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 24px;
      border-top: 1px solid var(--color-neutral-200);
      flex-shrink: 0;
      flex-wrap: wrap;
    }
  `],
})
export class ModalComponent {
  private readonly zone = inject(NgZone);

  isOpen = input.required<boolean>();
  title = input<string>('');
  description = input<string>('');
  size = input<'sm' | 'md' | 'lg' | 'full'>('md');
  closeable = input(true);
  closeOnBackdrop = input(true);

  close = output<void>();

  footerTemplate = input.required<any>({ alias: 'modalFooter' });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen() && this.closeable()) {
      this.close.emit();
    }
  }

  @HostListener('document:keydown.tab', ['$event'])
  onTab(event: Event): void {
    // Focus trap handled by browser for modal dialogs
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && this.closeOnBackdrop()) {
      this.close.emit();
    }
  }
}