/**
 * FindSpot — Input Component
 */

import { Component, input, output, signal, computed, forwardRef, HostBinding } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';

export type InputType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';

@Component({
  selector: 'fs-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => InputComponent),
    multi: true,
  }],
  template: `
    <div class="input-wrapper" [class]="wrapperClasses()">
      @if (label()) {
        <label [for]="id()" class="input-label">
          {{ label() }}
          @if (required()) {
            <span class="input-required" aria-hidden="true">*</span>
          }
        </label>
      }

      <div class="input-field-wrapper">
        @if (iconStart()) {
          <span class="input-icon input-icon-start" aria-hidden="true">{{ iconStart() }}</span>
        }

        <input
          [id]="id()"
          [type]="type()"
          [placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [readonly]="readonly()"
          [required]="required()"
          [aria-invalid]="invalid()"
          [aria-describedby]="hint() || error() ? (id() + '-hint') : null"
          [value]="value()"
          (input)="onInput($event)"
          (blur)="onBlur()"
          (focus)="onFocus()"
          class="input-field"
          [class]="{ 'input-invalid': invalid(), 'input-focused': focused() }"
        />

        @if (iconEnd()) {
          <span class="input-icon input-icon-end" aria-hidden="true">{{ iconEnd() }}</span>
        }

        @if (showClear() && value() && !disabled() && !readonly()) {
          <button
            type="button"
            class="input-clear"
            (click)="clear()"
            aria-label="Clear"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        }
      </div>

      @if (hint() && !error()) {
        <p [id]="id() + '-hint'" class="input-hint">{{ hint() }}</p>
      }
      @if (error()) {
        <p [id]="id() + '-hint'" class="input-error" role="alert">{{ error() }}</p>
      }
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; }

    .input-wrapper { display: flex; flex-direction: column; gap: 6px; }

    .input-label {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-neutral-700);
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .input-required { color: var(--color-error); }

    .input-field-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-field {
      width: 100%;
      padding: 12px 16px;
      font-family: inherit;
      font-size: 1rem;
      line-height: 1.5;
      color: var(--color-neutral-900);
      background: white;
      border: 2px solid var(--color-neutral-200);
      border-radius: 12px;
      transition: all 120ms ease-out;

      &::placeholder { color: var(--color-neutral-400); }

      &:hover:not(:disabled):not(.input-focused) {
        border-color: var(--color-neutral-300);
      }

      &.input-focused,
      &:focus {
        outline: none;
        border-color: var(--color-brand);
        box-shadow: 0 0 0 3px var(--color-brand-light);
      }

      &.input-invalid {
        border-color: var(--color-error);
        &:focus { box-shadow: 0 0 0 3px var(--color-error-light); }
      }

      &:disabled {
        background: var(--color-neutral-100);
        color: var(--color-neutral-500);
        cursor: not-allowed;
      }

      &:read-only { background: var(--color-neutral-50); }
    }

    .input-icon {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--color-neutral-400);
      pointer-events: none;
      font-size: 1.125rem;
    }

    .input-icon-start { left: 14px; }
    .input-icon-end { right: 14px; }

    .input-field-wrapper:has(.input-icon-start) .input-field { padding-left: 48px; }
    .input-field-wrapper:has(.input-icon-end) .input-field { padding-right: 48px; }
    .input-field-wrapper:has(.input-clear) .input-field { padding-right: 48px; }

    .input-clear {
      position: absolute;
      right: 14px;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      color: var(--color-neutral-400);
      transition: all 120ms;

      &:hover { background: var(--color-neutral-100); color: var(--color-neutral-900); }
    }

    .input-hint {
      font-size: 0.8125rem;
      color: var(--color-neutral-500);
      margin: 0;
    }

    .input-error {
      font-size: 0.8125rem;
      color: var(--color-error);
      margin: 0;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    /* States */
    .input-wrapper.compact .input-field { padding: 8px 12px; font-size: 0.875rem; }
  `],
})
export class InputComponent implements ControlValueAccessor {
  // Inputs
  id = input<string>(`input-${Math.random().toString(36).slice(2)}`);
  type = input<InputType>('text');
  label = input<string>('');
  placeholder = input<string>('');
  hint = input<string>('');
  error = input<string>('');
  disabled = input(false);
  readonly = input(false);
  required = input(false);
  iconStart = input<string>('');
  iconEnd = input<string>('');
  compact = input(false);

  // Internal state - use separate writable signal for disabled
  value = signal<string>('');
  focused = signal(false);
  touched = signal(false);
  private _disabled = signal(false);

  // ControlValueAccessor
  private onChange = (value: string) => {};
  private onTouched = () => {};

  // Computed
  wrapperClasses = computed(() => [
    'input-wrapper',
    this.compact() ? 'compact' : '',
  ].join(' '));

  // Use internal disabled signal for template binding
  isDisabled = computed(() => this.disabled() || this._disabled());
  showClear = computed(() => !!this.value() && !this.isDisabled() && !this.readonly());
  invalid = computed(() => !!this.error() && this.touched());

  // Events
  onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value.set(target.value);
    this.onChange(target.value);
  }

  onBlur(): void {
    this.focused.set(false);
    this.touched.set(true);
    this.onTouched();
  }

  onFocus(): void {
    this.focused.set(true);
  }

  clear(): void {
    this.value.set('');
    this.onChange('');
  }

  // ControlValueAccessor implementation
  writeValue(value: string): void {
    this.value.set(value || '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._disabled.set(isDisabled);
  }
}