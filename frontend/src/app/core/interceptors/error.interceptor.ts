/**
 * FindSpot — Error Interceptor
 * Handles global HTTP errors (401, 403, 500, etc.)
 */

import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { ApiService } from '../services/api.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const api = inject(ApiService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 - Unauthorized (token expired or invalid)
      if (error.status === 401) {
        // Clear auth and redirect to login if not already there
        if (!req.url.includes('/auth/login') && !req.url.includes('/auth/register')) {
          api.logout();
          router.navigate(['/auth'], { queryParams: { returnUrl: router.url } });
        }
      }

      // Handle 403 - Forbidden
      if (error.status === 403) {
        console.warn('[Auth] Access forbidden:', req.url);
        // Could show toast notification
      }

      // Handle 500 - Server error
      if (error.status >= 500) {
        console.error('[Server Error]', error);
        // Could show generic error toast
      }

      // Handle network errors
      if (error.status === 0) {
        console.error('[Network Error] Failed to connect to server');
      }

      return throwError(() => error);
    })
  );
};