/**
 * FindSpot — Profile Page (Placeholder)
 * Currently disabled for incremental development
 */

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { ButtonComponent } from '../../shared/components';

@Component({
  selector: 'fs-profile',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent],
  template: `
    <div class="placeholder-page">
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </svg>
      <h1>User Profile</h1>
      <p>My places, reviews, check-ins, and account settings</p>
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
export class ProfileComponent {}