/**
 * FindSpot — API Service
 * Centralized HTTP client with auth, error handling, and typed endpoints
 */

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

import {
  User,
  AuthTokens,
  RegisterDto,
  LoginDto,
  Category,
  Subcategory,
  Place,
  PlaceListItem,
  CreatePlaceDto,
  UpdatePlaceDto,
  PlacesQueryParams,
  NearbyQueryParams,
  PlacePhoto,
  Review,
  CreateReviewDto,
  CheckInAggregate,
  Report,
  CreateReportDto,
  PaginatedResponse,
  ApiError,
  CommunitySignal,
  PlaceStatus,
} from '../types';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // Auth state
  private authTokens: AuthTokens | null = null;
  private readonly authSubject = new BehaviorSubject<AuthTokens | null>(null);
  readonly auth$ = this.authSubject.asObservable();

  constructor() {
    // Restore tokens from localStorage on init
    const stored = localStorage.getItem('findspot_auth');
    if (stored) {
      try {
        this.authTokens = JSON.parse(stored);
        this.authSubject.next(this.authTokens);
      } catch {
        localStorage.removeItem('findspot_auth');
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // HTTP HELPERS
  // ─────────────────────────────────────────────────────────────────

  private getHeaders(includeAuth = true): HttpHeaders {
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (includeAuth && this.authTokens?.accessToken) {
      headers = headers.set('Authorization', `Bearer ${this.authTokens.accessToken}`);
    }
    return headers;
  }

  private getMultipartHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
    if (this.authTokens?.accessToken) {
      headers = headers.set('Authorization', `Bearer ${this.authTokens.accessToken}`);
    }
    // Don't set Content-Type for FormData — browser sets it with boundary
    return headers;
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let message = 'An unexpected error occurred';
    if (error.error instanceof ErrorEvent) {
      message = `Network error: ${error.error.message}`;
    } else {
      const apiError = error.error as ApiError;
      const rawMessage = apiError?.message || error.message || `HTTP ${error.status}`;
      message = Array.isArray(rawMessage) ? rawMessage.join(', ') : String(rawMessage);
    }
    console.error('[API Error]', error);
    return throwError(() => new Error(message));
  }

  private request<T>(method: string, endpoint: string, options: {
    body?: unknown;
    params?: HttpParams;
    headers?: HttpHeaders;
    responseType?: 'json';
  } = {}): Observable<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = options.headers || this.getHeaders();

    return this.http.request<T>(method, url, {
      body: options.body,
      params: options.params,
      headers,
      responseType: options.responseType || 'json',
    }).pipe(catchError(this.handleError));
  }

  private get<T>(endpoint: string, params?: HttpParams, auth = true): Observable<T> {
    return this.request<T>('GET', endpoint, { params, headers: this.getHeaders(auth) });
  }

  private post<T>(endpoint: string, body: unknown, auth = true): Observable<T> {
    return this.request<T>('POST', endpoint, { body, headers: this.getHeaders(auth) });
  }

  private patch<T>(endpoint: string, body: unknown, auth = true): Observable<T> {
    return this.request<T>('PATCH', endpoint, { body, headers: this.getHeaders(auth) });
  }

  private delete<T>(endpoint: string, auth = true): Observable<T> {
    return this.request<T>('DELETE', endpoint, { headers: this.getHeaders(auth) });
  }

  private postForm<T>(endpoint: string, formData: FormData): Observable<T> {
    return this.request<T>('POST', endpoint, {
      body: formData,
      headers: this.getMultipartHeaders(),
    });
  }

  // ─────────────────────────────────────────────────────────────────
  // AUTH
  // ─────────────────────────────────────────────────────────────────

  register(dto: RegisterDto): Observable<AuthTokens> {
    return this.post<AuthTokens>('/auth/register', dto, false).pipe(
      tap(tokens => this.setAuth(tokens))
    );
  }

  login(dto: LoginDto): Observable<AuthTokens> {
    return this.post<AuthTokens>('/auth/login', dto, false).pipe(
      tap(tokens => this.setAuth(tokens))
    );
  }

  verifyOtp(dto: { email: string; otpCode: string }): Observable<AuthTokens> {
    return this.post<AuthTokens>('/auth/verify-otp', dto, false).pipe(
      tap(tokens => this.setAuth(tokens))
    );
  }

  resendOtp(dto: { email: string }): Observable<{ message: string }> {
    return this.post<{ message: string }>('/auth/resend-otp', dto, false);
  }

  logout(): void {
    this.clearAuth();
  }

  getCurrentUser(): Observable<User> {
    return this.get<User>('/auth/me');
  }

  private setAuth(tokens: AuthTokens): void {
    this.authTokens = tokens;
    this.authSubject.next(tokens);
    localStorage.setItem('findspot_auth', JSON.stringify(tokens));
  }

  private clearAuth(): void {
    this.authTokens = null;
    this.authSubject.next(null);
    localStorage.removeItem('findspot_auth');
  }

  isAuthenticated(): boolean {
    return !!this.authTokens?.accessToken;
  }

  getToken(): string | null {
    return this.authTokens?.accessToken || null;
  }

  getUser(): User | null {
    return this.authTokens?.user || null;
  }

  hasRole(role: 'ADMIN'): boolean {
    return this.authTokens?.user.role === role;
  }

  // ─────────────────────────────────────────────────────────────────
  // CATEGORIES
  // ─────────────────────────────────────────────────────────────────

  getCategories(): Observable<Category[]> {
    return this.get<Category[]>('/categories', undefined, false);
  }

  getCategory(id: string): Observable<Category> {
    return this.get<Category>(`/categories/${id}`, undefined, false);
  }

  getSubcategories(categoryId: string): Observable<Subcategory[]> {
    return this.get<Subcategory[]>(`/categories/${categoryId}/subcategories`, undefined, false);
  }

  // ─────────────────────────────────────────────────────────────────
  // PLACES
  // ─────────────────────────────────────────────────────────────────

  getPlaces(params: PlacesQueryParams = {}): Observable<PaginatedResponse<PlaceListItem>> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.get<PaginatedResponse<PlaceListItem>>('/places', httpParams, false);
  }

  getNearbyPlaces(params: NearbyQueryParams): Observable<PlaceListItem[]> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.get<PlaceListItem[]>('/places/nearby', httpParams, false);
  }

  getPlaceBySlug(slug: string): Observable<Place> {
    return this.get<Place>(`/places/${slug}`, undefined, false);
  }

  getPlaceById(id: string): Observable<Place> {
    return this.get<Place>(`/places/${id}`, undefined, false);
  }

  createPlace(dto: CreatePlaceDto): Observable<Place> {
    return this.post<Place>('/places', dto);
  }

  updatePlace(id: string, dto: UpdatePlaceDto): Observable<Place> {
    return this.patch<Place>(`/places/${id}`, dto);
  }

  // ─────────────────────────────────────────────────────────────────
  // PHOTOS
  // ─────────────────────────────────────────────────────────────────

  getPhotos(placeId: string): Observable<PlacePhoto[]> {
    return this.get<PlacePhoto[]>(`/places/${placeId}/photos`, undefined, false);
  }

  uploadPhoto(placeId: string, file: File): Observable<PlacePhoto> {
    const formData = new FormData();
    formData.append('photo', file);
    return this.postForm<PlacePhoto>(`/places/${placeId}/photos`, formData);
  }

  // ─────────────────────────────────────────────────────────────────
  // REVIEWS
  // ─────────────────────────────────────────────────────────────────

  getReviews(placeId: string, page = 1, limit = 20): Observable<PaginatedResponse<Review>> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));
    return this.get<PaginatedResponse<Review>>(`/places/${placeId}/reviews`, params, false);
  }

  createReview(placeId: string, dto: CreateReviewDto): Observable<Review> {
    return this.post<Review>(`/places/${placeId}/reviews`, dto);
  }

  updateReview(reviewId: string, dto: Partial<CreateReviewDto>): Observable<Review> {
    return this.patch<Review>(`/reviews/${reviewId}`, dto);
  }

  deleteReview(reviewId: string): Observable<void> {
    return this.delete<void>(`/reviews/${reviewId}`);
  }

  // ─────────────────────────────────────────────────────────────────
  // CHECK-INS
  // ─────────────────────────────────────────────────────────────────

  checkIn(placeId: string): Observable<CheckInAggregate> {
    return this.post<CheckInAggregate>(`/places/${placeId}/check-in`, {});
  }

  getCheckInAggregate(placeId: string): Observable<CheckInAggregate> {
    return this.get<CheckInAggregate>(`/places/${placeId}/check-in/aggregate`, undefined, false);
  }

  // ─────────────────────────────────────────────────────────────────
  // REPORTS
  // ─────────────────────────────────────────────────────────────────

  createReport(dto: CreateReportDto): Observable<Report> {
    return this.post<Report>('/reports', dto);
  }

  // ─────────────────────────────────────────────────────────────────
  // ADMIN
  // ─────────────────────────────────────────────────────────────────

  getPendingPlaces(page = 1, limit = 20): Observable<PaginatedResponse<PlaceListItem>> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return this.get<PaginatedResponse<PlaceListItem>>('/admin/places/pending', params);
  }

  moderatePlace(id: string, action: 'approve' | 'reject' | 'suspend' | 'restore', reason?: string): Observable<Place> {
    return this.patch<Place>(`/admin/places/${id}/${action}`, { reason });
  }

  getPendingPhotos(page = 1, limit = 20): Observable<PaginatedResponse<PlacePhoto>> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return this.get<PaginatedResponse<PlacePhoto>>('/admin/photos/pending', params);
  }

  moderatePhoto(id: string, action: 'approve' | 'reject', reason?: string): Observable<PlacePhoto> {
    return this.patch<PlacePhoto>(`/admin/photos/${id}/${action}`, { reason });
  }

  getReports(page = 1, limit = 20): Observable<PaginatedResponse<Report>> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return this.get<PaginatedResponse<Report>>('/admin/reports', params);
  }

  resolveReport(id: string, action: 'resolve' | 'dismiss', notes?: string): Observable<Report> {
    return this.patch<Report>(`/admin/reports/${id}/${action}`, { notes });
  }

  getUsers(page = 1, limit = 20): Observable<PaginatedResponse<User>> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return this.get<PaginatedResponse<User>>('/admin/users', params);
  }

  moderateUser(id: string, action: 'suspend' | 'restore', reason?: string): Observable<User> {
    return this.patch<User>(`/admin/users/${id}/${action}`, { reason });
  }
}

// Helper to check if ApiError.message is array
function isArrayOfStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(v => typeof v === 'string');
}

declare global {
  interface ApiError {
    message?: string | string[];
  }
}