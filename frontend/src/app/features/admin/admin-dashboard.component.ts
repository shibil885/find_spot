/**
 * FindSpot — Admin Dashboard (Placeholder)
 * Currently disabled for incremental development
 */

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { ButtonComponent } from '../../shared/components';

@Component({
  selector: 'fs-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent],
  template: `
    <div class="placeholder-page">
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
      <h1>Admin Dashboard</h1>
      <p>Moderation queue for places, photos, reports, and user management</p>
      <p class="placeholder-note">This feature is temporarily disabled for incremental development</p>
      <fs-button variant="primary" routerLink="/auth">Go to Auth</fs-button>
    </div>
  `,
  styles: [`
    .placeholder-page {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: var(--color-neutral-50);
      text-align: center;
    }

    .placeholder-page svg {
      color: var(--color-brand);
      margin-bottom: 24px;
    }

    .placeholder-page h1 {
      font-size: 2rem;
      margin: 0 0 12px;
    }

    .placeholder-page p {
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
export class AdminDashboardComponent {}