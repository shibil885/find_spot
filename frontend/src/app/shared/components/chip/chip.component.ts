/**
 * FindSpot — Chip Component
 * Used for category filters, tags, badges
 */

import { Component, input, output, computed, HostBinding } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'fs-chip',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      [class]="classes()"
      [style.background-color]="bgColor()"
      [style.color]="textColor()"
      [style.border-color]="borderColor()"
      (click)="onClick($event)"
      (keydown.enter)="onClick($event)"
      (keydown.space)="onClick($event)"
      [tabindex]="selectable() ? 0 : -1"
      [attr.role]="selectable() ? 'button' : 'status'"
      [attr.aria-pressed]="selected()"
    >
      @if (icon()) {
        <span class="chip-icon" aria-hidden="true">{{ icon() }}</span>
      }
      <span class="chip-label"><ng-content /></span>
      @if (count() !== null) {
        <span class="chip-count">{{ count() }}</span>
      }
      @if (selectable() && !removable()) {
        <span class="chip-check" aria-hidden="true">✓</span>
      }
      @if (removable()) {
        <button
          type="button"
          class="chip-remove"
          (click)="onRemove($event)"
          aria-label="Remove"
        >×</button>
      }
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }

    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      font-size: 0.875rem;
      font-weight: 500;
      line-height: 1;
      border-radius: 9999px;
      border: 1px solid transparent;
      white-space: nowrap;
      transition: all 120ms ease-out;
      cursor: default;
      user-select: none;

      .chip-icon { font-size: 1em; line-height: 1; }
      .chip-label { line-height: 1; }
      .chip-count {
        min-width: 20px;
        height: 20px;
        padding: 0 6px;
        font-size: 0.7rem;
        font-weight: 600;
        line-height: 20px;
        text-align: center;
        border-radius: 9999px;
        background: rgba(0,0,0,0.15);
        color: inherit;
      }
      .chip-check {
        width: 16px;
        height: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        color: inherit;
        opacity: 0;
        transition: opacity 120ms;
      }
      .chip-remove {
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.25rem;
        line-height: 1;
        color: inherit;
        opacity: 0.7;
        border: none;
        background: transparent;
        border-radius: 50%;
        cursor: pointer;
        margin-left: 4px;
        transition: opacity 120ms, background 120ms;

        &:hover { opacity: 1; background: rgba(0,0,0,0.1); }
        &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
      }
    }

    /* Variants */
    .chip-filter {
      background: var(--color-neutral-100);
      color: var(--color-neutral-700);
      border-color: var(--color-neutral-200);

      &.chip-selected {
        background: var(--color-brand);
        color: white;
        border-color: var(--color-brand);

        .chip-count { background: rgba(255,255,255,0.2); }
        .chip-check { opacity: 1; }
      }

      &:not(.chip-selected):hover {
        background: var(--color-neutral-200);
      }
    }

    .chip-category {
      background: var(--color-brand-light);
      color: var(--color-brand);
      border-color: var(--color-brand-light);

      &:hover { background: var(--color-brand); color: white; border-color: var(--color-brand); }
    }

    .chip-status {
      font-size: 0.75rem;
      padding: 4px 10px;
    }

    .chip-tag {
      background: var(--color-neutral-100);
      color: var(--color-neutral-700);
      border-color: var(--color-neutral-200);
      font-size: 0.75rem;
      padding: 4px 10px;
    }
  `],
})
export class ChipComponent {
  // Inputs
  variant = input<'filter' | 'category' | 'status' | 'tag'>('filter');
  selected = input(false);
  selectable = input(false);
  removable = input(false);
  icon = input<string>('');
  count = input<number | null>(null);
  color = input<string>(''); // Custom color for category chips

  // Outputs
  clicked = output<void>();
  removed = output<void>();

  // Computed styles
  bgColor = computed(() => {
    if (this.variant() === 'category' && this.color()) {
      return `${this.color()}15`; // 10% opacity
    }
    return '';
  });

  textColor = computed(() => {
    if (this.variant() === 'category' && this.color()) {
      return this.color();
    }
    return '';
  });

  borderColor = computed(() => {
    if (this.variant() === 'category' && this.color()) {
      return `${this.color()}33`; // 20% opacity
    }
    return '';
  });

  classes = computed(() => [
    'chip',
    `chip-${this.variant()}`,
    this.selected() ? 'chip-selected' : '',
    this.selectable() ? 'chip-selectable' : '',
  ].join(' '));

  onClick(event: Event): void {
    if (this.selectable() || this.variant() === 'filter') {
      event.stopPropagation();
      this.clicked.emit();
    }
  }

  onRemove(event: Event): void {
    event.stopPropagation();
    this.removed.emit();
  }
}