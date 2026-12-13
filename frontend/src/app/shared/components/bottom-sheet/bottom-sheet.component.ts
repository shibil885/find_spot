/**
 * FindSpot — Bottom Sheet Component
 * Mobile-first draggable sheet for place details, lists, forms
 */

import { Component, input, output, inject, ViewChild, ElementRef, HostListener, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgZone } from '@angular/core';

export type BottomSheetSize = 'peek' | 'half' | 'full';

@Component({
  selector: 'fs-bottom-sheet',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div
        class="sheet-backdrop"
        [class.visible]="isOpen()"
        (click)="onBackdropClick($event)"
      ></div>

      <div
        #sheetRef
        class="sheet"
        [class]="sheetClasses()"
        [style.transform]="dragTransform()"
        [style.transition]="dragTransition()"
        (panstart)="onPanStart($event)"
        (panmove)="onPanMove($event)"
        (panend)="onPanEnd($event)"
      >
        <!-- Drag handle -->
        <div class="sheet-handle" aria-hidden="true">
          <div class="sheet-handle-bar"></div>
        </div>

        <!-- Header -->
        @if (title() || subtitle() || headerTemplate()) {
          <header class="sheet-header">
            @if (headerTemplate()) {
              <ng-container [ngTemplateOutlet]="headerTemplate()" />
            } @else {
              <div class="sheet-header-content">
                @if (title()) {
                  <h2 class="sheet-title">{{ title() }}</h2>
                }
                @if (subtitle()) {
                  <p class="sheet-subtitle">{{ subtitle() }}</p>
                }
              </div>
              @if (closeable()) {
                <button
                  type="button"
                  class="sheet-close"
                  (click)="close.emit()"
                  aria-label="Close"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                  </svg>
                </button>
              }
            }
          </header>
        }

        <!-- Content -->
        <div class="sheet-content" #contentRef>
          <ng-content />
        </div>

        <!-- Footer -->
        @if (footerTemplate()) {
          <footer class="sheet-footer">
            <ng-container [ngTemplateOutlet]="footerTemplate()" />
          </footer>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }

    .sheet-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(2px);
      opacity: 0;
      pointer-events: none;
      z-index: 300;
      transition: opacity 200ms ease-out;

      &.visible {
        opacity: 1;
        pointer-events: auto;
      }
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .sheet {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      background: white;
      border-radius: 20px 20px 0 0;
      box-shadow: 0 -10px 40px rgba(0,0,0,0.15);
      display: flex;
      flex-direction: column;
      max-height: 100vh;
      z-index: 400;
      touch-action: pan-y;
      will-change: transform;
    }

    .sheet-peek { height: 120px; }
    .sheet-half { height: 50vh; min-height: 300px; max-height: 70vh; }
    .sheet-full { height: 90vh; max-height: 90vh; }

    @keyframes slideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }

    .sheet-handle {
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .sheet-handle-bar {
      width: 40px;
      height: 4px;
      background: var(--color-neutral-300);
      border-radius: 2px;
      transition: background 120ms;
    }

    .sheet:hover .sheet-handle-bar,
    .sheet.dragging .sheet-handle-bar {
      background: var(--color-neutral-400);
    }

    .sheet-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 8px 20px 16px;
      border-bottom: 1px solid var(--color-neutral-200);
      flex-shrink: 0;
      gap: 16px;
    }

    .sheet-header-content { flex: 1; min-width: 0; }

    .sheet-title {
      font-size: 1.125rem;
      font-weight: 600;
      color: var(--color-neutral-950);
      margin: 0 0 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sheet-subtitle {
      font-size: 0.875rem;
      color: var(--color-neutral-500);
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sheet-close {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 10px;
      color: var(--color-neutral-500);
      flex-shrink: 0;
      transition: all 120ms;

      &:hover { background: var(--color-neutral-100); color: var(--color-neutral-900); }
      &:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 2px; }
    }

    .sheet-content {
      flex: 1;
      overflow-y: auto;
      padding: 16px 20px 24px;
      min-height: 0;
      -webkit-overflow-scrolling: touch;
    }

    .sheet-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 20px;
      border-top: 1px solid var(--color-neutral-200);
      flex-shrink: 0;
      flex-wrap: wrap;
      background: white;
      border-radius: 0 0 20px 20px;
    }

    /* Animation handled via transform */
  `],
})
export class BottomSheetComponent {
  private readonly zone = inject(NgZone);
  @ViewChild('sheetRef') sheetRef?: ElementRef<HTMLDivElement>;
  @ViewChild('contentRef') contentRef?: ElementRef<HTMLDivElement>;

  isOpen = input.required<boolean>();
  title = input<string>('');
  subtitle = input<string>('');
  size = input<BottomSheetSize>('half');
  closeable = input(true);
  closeOnBackdrop = input(true);
  dragEnabled = input(true);

  close = output<void>();
  sizeChanged = output<BottomSheetSize>();

  headerTemplate = input<any>();
  footerTemplate = input<any>();

  // Drag state
  private dragStartY = 0;
  private sheetStartY = 0;
  private isDragging = false;
  private currentSize: BottomSheetSize = 'half';

  // Computed classes
  sheetClasses = computed(() => [
    'sheet',
    `sheet-${this.size()}`,
    this.isDragging ? 'dragging' : '',
  ].join(' '));

  // Drag transform
  dragTransform = signal('translateY(0)');
  dragTransition = signal('');

  ngOnInit(): void {
    this.currentSize = this.size();
  }

  onPanStart(event: any): void {
    if (!this.dragEnabled()) return;
    this.isDragging = true;
    this.dragStartY = event.center?.y || event.clientY;
    this.dragTransition.set('none');
  }

  onPanMove(event: any): void {
    if (!this.isDragging || !this.dragEnabled()) return;

    const currentY = event.center?.y || event.clientY;
    const deltaY = currentY - this.dragStartY;

    // Only allow dragging down (closing direction)
    if (deltaY > 0) {
      this.dragTransform.set(`translateY(${deltaY}px)`);
    }
  }

  onPanEnd(event: any): void {
    if (!this.isDragging) return;
    this.isDragging = false;

    const currentY = event.center?.y || event.clientY;
    const deltaY = currentY - this.dragStartY;
    const velocity = event.velocityY || 0;

    // Determine if we should close
    const threshold = 100;
    const shouldClose = deltaY > threshold || velocity > 0.5;

    this.dragTransition.set('transform 200ms ease-out');

    if (shouldClose) {
      this.dragTransform.set('translateY(100%)');
      setTimeout(() => this.close.emit(), 200);
    } else {
      this.dragTransform.set('translateY(0)');
    }

    setTimeout(() => {
      this.dragTransition.set('');
      this.dragTransform.set('translateY(0)');
    }, 250);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && this.closeOnBackdrop()) {
      this.close.emit();
    }
  }
}