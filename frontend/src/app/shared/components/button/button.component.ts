/**
 * FindSpot — Button Component
 */

import { Component, input, output, computed, HostBinding } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'fs-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [class]="classes()"
      (click)="onClick($event)"
    >
      @if (loading()) {
        <span class="btn-spinner" aria-hidden="true"></span>
        <span class="btn-text">{{ loadingText() }}</span>
      } @else {
        @if (iconStart()) {
          <span class="btn-icon" aria-hidden="true">{{ iconStart() }}</span>
        }
        <span class="btn-text"><ng-content /></span>
        @if (iconEnd()) {
          <span class="btn-icon" aria-hidden="true">{{ iconEnd() }}</span>
        }
      }
    </button>
  `,
  styles: [`
    :host { display: inline-flex; }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-family: inherit;
      font-weight: 500;
      border: 2px solid transparent;
      border-radius: 12px;
      cursor: pointer;
      transition: all 120ms ease-out;
      white-space: nowrap;
      text-decoration: none;

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      &:focus-visible {
        outline: 2px solid var(--color-brand);
        outline-offset: 2px;
      }
    }

    .btn-icon { font-size: 1em; line-height: 1; }
    .btn-spinner {
      width: 1em;
      height: 1em;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    /* Sizes */
    .btn-sm { padding: 6px 12px; font-size: 0.875rem; }
    .btn-md { padding: 10px 20px; font-size: 1rem; }
    .btn-lg { padding: 14px 28px; font-size: 1.125rem; }

    /* Variants */
    .btn-primary {
      background: var(--color-brand);
      color: white;
      border-color: var(--color-brand);

      &:hover:not(:disabled) {
        background: var(--color-brand-hover);
        border-color: var(--color-brand-hover);
      }
      &:active:not(:disabled) { transform: scale(0.98); }
    }

    .btn-secondary {
      background: var(--color-neutral-100);
      color: var(--color-neutral-900);
      border-color: var(--color-neutral-200);

      &:hover:not(:disabled) {
        background: var(--color-neutral-200);
        border-color: var(--color-neutral-300);
      }
    }

    .btn-outline {
      background: transparent;
      color: var(--color-brand);
      border-color: var(--color-brand);

      &:hover:not(:disabled) {
        background: var(--color-brand-light);
      }
    }

    .btn-ghost {
      background: transparent;
      color: var(--color-neutral-700);
      border-color: transparent;

      &:hover:not(:disabled) {
        background: var(--color-neutral-100);
        color: var(--color-neutral-900);
      }
    }

    .btn-danger {
      background: var(--color-error);
      color: white;
      border-color: var(--color-error);

      &:hover:not(:disabled) {
        background: #b91c1c;
        border-color: #b91c1c;
      }
    }

    /* Full width */
    .btn-full { width: 100%; }
  `],
})
export class ButtonComponent {
  // Inputs
  variant = input<ButtonVariant>('primary');
  size = input<ButtonSize>('md');
  type = input<'button' | 'submit' | 'reset'>('button');
  disabled = input(false);
  loading = input(false);
  loadingText = input('Loading...');
  fullWidth = input(false);
  iconStart = input<string>('');
  iconEnd = input<string>('');

  // Outputs
  clicked = output<MouseEvent>();

  // Computed classes
  classes = computed(() => [
    'btn',
    `btn-${this.variant()}`,
    `btn-${this.size()}`,
    this.fullWidth() ? 'btn-full' : '',
  ].filter(Boolean).join(' '));

  onClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.clicked.emit(event);
    }
  }
}