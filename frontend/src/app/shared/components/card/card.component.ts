/**
 * FindSpot — Card Component
 */

import { Component, input, contentChild, TemplateRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'fs-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article [class]="classes()">
      @if (image()) {
        <div class="card-image">
          <img [src]="image()" [alt]="imageAlt()" loading="lazy" />
          @if (badge()) {
            <span class="card-badge">{{ badge() }}</span>
          }
        </div>
      }

      <div class="card-content">
        @if (headerTemplate()) {
          <header class="card-header">
            <ng-container [ngTemplateOutlet]="headerTemplate()" />
          </header>
        } @else if (title() || subtitle()) {
          <header class="card-header">
            @if (title()) {
              <h3 class="card-title">{{ title() }}</h3>
            }
            @if (subtitle()) {
              <p class="card-subtitle">{{ subtitle() }}</p>
            }
          </header>
        }

        <div class="card-body">
          <ng-content />
        </div>

        @if (footerTemplate()) {
          <footer class="card-footer">
            <ng-container [ngTemplateOutlet]="footerTemplate()" />
          </footer>
        }
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; }

    .card {
      background: white;
      border-radius: 16px;
      box-shadow: var(--shadow-sm);
      border: 1px solid var(--color-neutral-200);
      overflow: hidden;
      transition: box-shadow 200ms ease-out, transform 200ms ease-out;

      &.card-hoverable:hover {
        box-shadow: var(--shadow-lg);
        transform: translateY(-2px);
      }

      &.card-elevated { box-shadow: var(--shadow-md); }
      &.card-flat { box-shadow: none; border: 1px solid var(--color-neutral-200); }
      &.card-outlined { border: 2px solid var(--color-neutral-200); box-shadow: none; }
    }

    .card-image {
      position: relative;
      overflow: hidden;

      img {
        width: 100%;
        height: 200px;
        object-fit: cover;
        transition: transform 300ms ease-out;
      }

      .card:hover img { transform: scale(1.03); }
    }

    .card-badge {
      position: absolute;
      top: 12px;
      right: 12px;
      padding: 4px 10px;
      font-size: 0.75rem;
      font-weight: 600;
      border-radius: 9999px;
      background: rgba(0,0,0,0.7);
      color: white;
      backdrop-filter: blur(4px);
    }

    .card-content { padding: 20px; }

    .card-header {
      margin-bottom: 12px;

      .card-title {
        font-size: 1.125rem;
        font-weight: 600;
        color: var(--color-neutral-950);
        margin: 0;
        line-height: 1.3;
      }

      .card-subtitle {
        font-size: 0.875rem;
        color: var(--color-neutral-500);
        margin: 4px 0 0;
      }
    }

    .card-body {
      color: var(--color-neutral-700);
      line-height: 1.6;
    }

    .card-footer {
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid var(--color-neutral-200);
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
  `],
})
export class CardComponent {
  variant = input<'default' | 'elevated' | 'flat' | 'outlined'>('default');
  hoverable = input(false);
  image = input<string>('');
  imageAlt = input<string>('');
  badge = input<string>('');
  title = input<string>('');
  subtitle = input<string>('');

  headerTemplate = contentChild<TemplateRef<unknown>>('cardHeader');
  footerTemplate = contentChild<TemplateRef<unknown>>('cardFooter');

  classes = computed(() => [
    'card',
    `card-${this.variant()}`,
    this.hoverable() ? 'card-hoverable' : '',
  ].join(' '));
}