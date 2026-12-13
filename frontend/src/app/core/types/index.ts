/**
 * FindSpot — Core Type Definitions
 * Matches backend API contracts
 */

// ─────────────────────────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────────────────────────

export enum Role {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum PlaceStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export enum PhotoStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum ReportTargetType {
  PLACE = 'PLACE',
  PHOTO = 'PHOTO',
  REVIEW = 'REVIEW',
}

export enum ReportReason {
  IRRELEVANT = 'IRRELEVANT',
  WRONG_LOCATION = 'WRONG_LOCATION',
  INAPPROPRIATE = 'INAPPROPRIATE',
  SPAM = 'SPAM',
  ADVERTISEMENT = 'ADVERTISEMENT',
  DUPLICATE = 'DUPLICATE',
  MISLEADING = 'MISLEADING',
  OTHER = 'OTHER',
}

export enum ReportStatus {
  OPEN = 'OPEN',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

export enum ModerationActionType {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  SUSPEND = 'SUSPEND',
  RESTORE = 'RESTORE',
  WARN = 'WARN',
}

export enum CommunitySignal {
  POPULAR = 'Popular',
  TRENDING = 'Trending',
  COMMUNITY_VERIFIED = 'Community Verified',
  NEW = 'New',
  NONE = 'None',
}

// ─────────────────────────────────────────────────────────────────
// CORE INTERFACES
// ─────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}

// ─────────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  username: string;
  phone: string | null;
  role: Role;
  isSuspended: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  user: User & { isEmailVerified: boolean };
}

export interface RegisterDto {
  email: string;
  username: string;
  phone?: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface VerifyOtpDto {
  email: string;
  otpCode: string;
}

export interface ResendOtpDto {
  email: string;
}

// ─────────────────────────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  isActive: boolean;
  sortOrder: number;
  subcategories?: Subcategory[];
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  isActive: boolean;
}

// ─────────────────────────────────────────────────────────────────
// PLACES
// ─────────────────────────────────────────────────────────────────

export interface Place {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: PlaceStatus;
  latitude: number;
  longitude: number;
  categoryId: string;
  subcategoryId: string | null;
  createdById: string;
  visitCount: number;
  recentVisitCount: number;
  reviewCount: number;
  averageRating: number | null;
  photoCount: number;
  region: string;
  district: string;
  createdAt: string;
  updatedAt: string;
  category: Category;
  subcategory: Subcategory | null;
  createdBy: Pick<User, 'id' | 'username'>;
  photos: PlacePhoto[];
  communitySignal: CommunitySignal | null;
}

export interface PlaceListItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  latitude: number;
  longitude: number;
  category: Pick<Category, 'id' | 'name' | 'slug' | 'icon' | 'color'>;
  subcategory: Pick<Subcategory, 'id' | 'name' | 'slug'> | null;
  status: PlaceStatus;
  visitCount: number;
  recentVisitCount: number;
  reviewCount: number;
  averageRating: number | null;
  photoCount: number;
  primaryPhoto?: PlacePhoto;
  communitySignal: CommunitySignal | null;
  distanceMeters?: number;
}

export interface CreatePlaceDto {
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  categoryId: string;
  subcategoryId?: string;
  region?: string;
  district?: string;
}

export interface UpdatePlaceDto {
  name?: string;
  description?: string;
  categoryId?: string;
  subcategoryId?: string | null;
}

export interface PlacesQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  subcategory?: string;
  status?: PlaceStatus;
  region?: string;
  sort?: 'recent' | 'rating' | 'visits';
  signal?: 'trending' | 'popular';
}

export interface NearbyQueryParams {
  lat: number;
  lng: number;
  radius?: number;
  category?: string;
  limit?: number;
}

// ─────────────────────────────────────────────────────────────────
// PHOTOS
// ─────────────────────────────────────────────────────────────────

export interface PlacePhoto {
  id: string;
  placeId: string;
  uploadedById: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  status: PhotoStatus;
  isPrimary: boolean;
  altText: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────────────────────────
// REVIEWS
// ─────────────────────────────────────────────────────────────────

export interface Review {
  id: string;
  placeId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  user: Pick<User, 'id' | 'username'>;
}

export interface CreateReviewDto {
  rating: number;
  comment?: string;
}

// ─────────────────────────────────────────────────────────────────
// CHECK-INS
// ─────────────────────────────────────────────────────────────────

export interface CheckInAggregate {
  visitCount: number;
  recentVisitCount: number;
  hasCheckedInToday: boolean;
}

// ─────────────────────────────────────────────────────────────────
// REPORTS
// ─────────────────────────────────────────────────────────────────

export interface Report {
  id: string;
  reportedById: string;
  targetType: ReportTargetType;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  placeId: string | null;
  photoId: string | null;
  reviewId: string | null;
  createdAt: string;
  updatedAt: string;
  reportedBy: Pick<User, 'id' | 'username'>;
}

export interface CreateReportDto {
  targetType: ReportTargetType;
  reason: ReportReason;
  description?: string;
  placeId?: string;
  photoId?: string;
  reviewId?: string;
}

// ─────────────────────────────────────────────────────────────────
// MAP
// ─────────────────────────────────────────────────────────────────

export interface MapMarkerData {
  id: string;
  name: string;
  slug: string;
  latitude: number;
  longitude: number;
  category: Pick<Category, 'slug' | 'icon' | 'color'>;
  communitySignal: CommunitySignal | null;
  visitCount: number;
  primaryPhoto?: PlacePhoto;
}

export interface MapViewport {
  lat: number;
  lng: number;
  zoom: number;
}