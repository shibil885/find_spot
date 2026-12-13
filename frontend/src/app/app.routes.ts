import { Routes } from '@angular/router';

export const routes: Routes = [
  // ─── Feature: Auth (currently active) ───
  {
    path: 'auth',
    loadComponent: () => import('./features/auth/auth-page.component').then(m => m.AuthPageComponent),
  },

  // ─── Feature: Map (commented out for incremental development) ───
  // {
  //   path: '',
  //   loadComponent: () => import('./features/map/map.component').then(m => m.MapComponent),
  //   title: 'FindSpot — Discover Local Places',
  // },

  // ─── Feature: Place Detail (commented out) ───
  // {
  //   path: 'places/:slug',
  //   loadComponent: () => import('./features/places/place-detail.component').then(m => m.PlaceDetailComponent),
  // },

  // ─── Feature: Profile (commented out) ───
  // {
  //   path: 'profile',
  //   loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent),
  //   // TODO: add auth guard
  // },

  // ─── Feature: Admin (commented out) ───
  // {
  //   path: 'admin',
  //   loadComponent: () => import('./features/admin/admin-dashboard.component').then(m => m.AdminDashboardComponent),
  //   // TODO: add auth + admin guard
  // },

  // Default redirect to auth for now
  {
    path: '',
    redirectTo: 'auth',
    pathMatch: 'full',
  },

  // Catch-all
  {
    path: '**',
    redirectTo: 'auth',
  },
];