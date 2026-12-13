/**
 * FindSpot — Map Component (Placeholder)
 * Currently disabled for incremental development
 */

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ButtonComponent } from '../../shared/components';

@Component({
  selector: 'fs-map',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  template: `
    <div class="map-placeholder">
      <div class="placeholder-content">
        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
        </svg>
        <h1>Map Feature</h1>
        <p>Interactive map with markers, nearby search, and place discovery</p>
        <p class="placeholder-note">This feature is temporarily disabled for incremental development</p>
        <fs-button variant="primary" routerLink="/auth">Go to Auth</fs-button>
      </div>
    </div>
  `,
  styles: [`
    .map-placeholder {
      position: relative;
      width: 100%;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--color-neutral-50);
    }

    .placeholder-content {
      text-align: center;
      padding: 24px;
      max-width: 400px;
    }

    .placeholder-content svg {
      color: var(--color-brand);
      margin-bottom: 24px;
    }

    .placeholder-content h1 {
      font-size: 2rem;
      margin: 0 0 12px;
    }

    .placeholder-content p {
      color: var(--color-neutral-600);
      margin: 0 0 8px;
    }

    .placeholder-note {
      font-size: 0.875rem;
      color: var(--color-neutral-400);
      margin: 24px 0 0 !important;
    }
  `],
})
export class MapComponent {}