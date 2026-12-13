/**
 * FindSpot — Auth Interceptor
 * Attaches JWT token to outgoing requests
 */

import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpRequest, HttpHandlerFn } from '@angular/common/http';

import { ApiService } from '../services/api.service';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const api = inject(ApiService);
  const token = api.getToken();

  if (!token) {
    return next(req);
  }

  // Don't add token to auth endpoints (they handle their own)
  if (req.url.includes('/auth/login') || req.url.includes('/auth/register')) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authReq);
};