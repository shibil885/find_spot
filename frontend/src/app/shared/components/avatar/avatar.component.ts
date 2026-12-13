/**
 * FindSpot — Avatar Component
 */

import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'fs-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="avatar"
      [class]="classes()"
      [style.background-color]="bgColor()"
      [style.color]="textColor()"
      [title]="title()"
    >
      @if (src()) {
        <img [src]="src()" [alt]="alt()" loading="lazy" />
      } @else {
        <span class="avatar-text">{{ initials() }}</span>
      }
      @if (status()) {
        <span class="avatar-status" [class]="status()"></span>
      }
    </div>
  `,
  styles: [`
    .avatar {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      border-radius: 50%;
      overflow: hidden;
      background: var(--color-neutral-200);
      color: var(--color-neutral-600);
      font-weight: 600;
      vertical-align: middle;
    }

    .avatar-xs { width: 24px; height: 24px; font-size: 0.625rem; }
    .avatar-sm { width: 32px; height: 32px; font-size: 0.75rem; }
    .avatar-md { width: 40px; height: 40px; font-size: 0.875rem; }
    .avatar-lg { width: 56px; height: 56px; font-size: 1.125rem; }
    .avatar-xl { width: 72px; height: 72px; font-size: 1.5rem; }

    img { width: 100%; height: 100%; object-fit: cover; }

    .avatar-text { line-height: 1; }

    .avatar-status {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 25%;
      height: 25%;
      border-radius: 50%;
      border: 2px solid white;
      background: var(--color-neutral-400);

      &.online { background: var(--color-success); }
      &.away { background: var(--color-warning); }
      &.busy { background: var(--color-error); }
      &.offline { background: var(--color-neutral-400); }
    }
  `],
})
export class AvatarComponent {
  src = input<string>('');
  alt = input<string>('');
  name = input<string>('');
  size = input<'xs' | 'sm' | 'md' | 'lg' | 'xl'>('md');
  status = input<'online' | 'away' | 'busy' | 'offline'>('offline');
  color = input<string>('');

  title = computed(() => this.name() || 'User avatar');

  initials = computed(() => {
    const n = this.name().trim();
    if (!n) return '?';
    const parts = n.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });

  classes = computed(() => `avatar avatar-${this.size()}`);
  bgColor = computed(() => this.color() || '');
  textColor = computed(() => this.color() ? 'white' : '');
}