# FindSpot Backend — Development Status & Checklist

> Audited against [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) and the current contents of [`backend/`](./backend).
> **See also:** [FEATURE_CHECKLIST.md](./FEATURE_CHECKLIST.md) — Full-stack feature breakdown (DB + Backend + Frontend) for incremental development.

## Summary

The backend foundation is scaffolded with **NestJS 12**, **TypeScript (strict)**, **Prisma 7**, and **PostgreSQL + PostGIS**. The database schema, migration, seed data, global security middleware, authentication, core place CRUD/nearby PostGIS search, photo upload + thumbnailing, reviews, check-ins, and local file storage are implemented.

**Important current blocker:** [`backend/src/app.module.ts`](./backend/src/app.module.ts) imports `UsersModule`, `CategoriesModule`, `ReportsModule`, and `AdminModule`, but:
- `src/users/`, `src/categories/`, and `src/admin/` do not exist yet.
- `src/reports/` only has `reports.service.ts` and `dto/report.dto.ts` (missing `reports.module.ts` and `reports.controller.ts`).

Because of those missing files, the NestJS app will not compile/boot until those modules are created or removed from `AppModule`.

## Next Steps (Backend Priority Order)

Per [FEATURE_CHECKLIST.md](./FEATURE_CHECKLIST.md#development-workflow), the immediate backend priorities are:

1. **Categories Module** — Required by Places (categoryId FK)
2. **Users Module** — Required for profile, submissions
3. **Reports Module + Controller** — Required for reporting flow
4. **Admin Module** — Depends on Users, Reports, Categories
5. **Places: missing endpoints** (by-id, bbox, rate limit, full-text)
6. **Photos: S3 adapter + management endpoints**
7. **Reviews: update/delete own**
8. **Check-ins: recentVisitCount decay**
9. **Testing: unit + E2E tests**

---

## 1. Project Setup, Configuration & Infrastructure

- [x] **NestJS 12 + TypeScript setup** (`backend/package.json`, `tsconfig.json`, `tsconfig.build.json`) with `strict: true`
- [x] **Docker Compose for PostgreSQL + PostGIS** (`docker-compose.yml` using `postgis/postgis:18-3.6`)
- [x] **Environment template** (`.env.example` with DB, JWT, Map, Storage, Upload, Anti-Abuse, Signal thresholds, CORS)
- [x] **Centralized config** (`backend/src/config/app.config.ts`) with required `JWT_SECRET` check
- [x] **Global app bootstrap** (`backend/src/main.ts`):
  - [x] `helmet()` security headers
  - [x] CORS configured via `CORS_ORIGINS`
  - [x] Global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`, `enableImplicitConversion`)
  - [x] Global `/api` route prefix
  - [x] Swagger docs at `/api/docs` (when `APP_ENV !== 'production'`)
- [x] **Global rate limiting** via `ThrottlerModule` in `AppModule` (120 requests/min per IP)
- [ ] **Local uploads static file serving** (e.g., serving `./uploads` at `/uploads` in dev when `STORAGE_PROVIDER=local`)
- [ ] **Consistent API response / global exception filter** (`PROJECT_CONTEXT.md` §23)
- [ ] **ESLint / Prettier config files** (`eslint.config.*` / `.prettierrc` in `backend/`)

---

## 2. Database Schema, PostGIS & Seed Data (`backend/prisma/`)

- [x] **Prisma schema** (`backend/prisma/schema.prisma`) with `postgresqlExtensions` (`postgis` 3.6)
- [x] **Enums defined**: `Role`, `PlaceStatus`, `PhotoStatus`, `ReportTargetType`, `ReportReason`, `ReportStatus`, `ModerationActionType`
- [x] **Models defined**: `User`, `Category`, `Subcategory`, `Place`, `Photo`, `Review`, `CheckIn`, `Report`, `ModerationAction`
- [x] **Initial SQL migration** (`backend/prisma/migrations/0001_initial_schema/migration.sql`):
  - [x] `CREATE EXTENSION IF NOT EXISTS postgis`
  - [x] `places.location` as `GEOGRAPHY(Point, 4326)`
  - [x] `trigger_sync_place_location` DB trigger syncing `latitude`/`longitude` -> `location`
  - [x] Spatial GIST index (`places_location_gist_idx`) and standard indexes on status, category, slug, region, createdAt, rating, etc.
  - [x] Constraints (`reviews` unique `(place_id, user_id)`, rating `CHECK (rating BETWEEN 1 AND 5)`)
- [x] **Prisma module & service** (`backend/src/prisma/prisma.module.ts`, `prisma.service.ts`)
- [x] **Seed script** (`backend/prisma/seed.ts`):
  - [x] 4 categories (`Nature`, `Food`, `Hangout`, `Photography`) + subcategories
  - [x] Admin user (`admin@findspot.local`) and demo user (`demo@findspot.local`)
  - [x] 4 clearly marked `[DEMO]` Kozhikode places (3 `APPROVED`, 1 `PENDING`) with PostGIS points

---

## 3. Authentication & Authorization (`backend/src/auth/`)

- [x] **Registration** (`POST /api/auth/register`, rate-limited 5/min/IP, `bcrypt` 12 salt rounds, forces `Role.USER`)
- [x] **Login** (`POST /api/auth/login`, rate-limited 10/min/IP, constant-time dummy hash check, blocks suspended users)
- [x] **JWT strategy & global guards**:
  - [x] `JwtStrategy` re-validating user and `isSuspended` against DB
  - [x] Global `JwtAuthGuard` (`APP_GUARD`) with `@Public()` opt-out decorator
  - [x] Global `RolesGuard` (`APP_GUARD`) with `@Roles()` decorator
  - [x] `@CurrentUser()` parameter decorator
- [ ] **Logout / current user profile endpoints** (`POST /api/auth/logout`, `GET /api/auth/me` or `/users/me`)

---

## 4. Places & Geospatial Search (`backend/src/places/`)

- [x] **Create place** (`POST /api/places`, authenticated):
  - [x] Validates category & subcategory
  - [x] PostGIS duplicate detection (`ST_DWithin` within configurable `DUPLICATE_DETECTION_RADIUS_METERS` on `PENDING`/`APPROVED` places, returns 409 with `nearbyPlaces`)
  - [x] Unique slug generation (`slugify` + counter suffix)
  - [x] Inserts with `PENDING` status and PostGIS `ST_MakePoint`
- [x] **List & filter places** (`GET /api/places`, `@Public()`):
  - [x] Pagination (`page`, `limit`)
  - [x] Publicly restricted to `APPROVED` places
  - [x] Filters: `region`, `category`, `subcategory`, `signal` (`trending` / `popular`), `search` (`ILIKE` across name, description, category, subcategory)
  - [x] Sorting: `recent`, `rating`, `visits`
  - [x] Computes `communitySignal` badge (`Popular`, `Trending`, `Community Verified`, `New`) from config thresholds
- [x] **Nearby search** (`GET /api/places/nearby`, `@Public()`):
  - [x] PostGIS `ST_DWithin` & `ST_Distance` ordered by distance
  - [x] Optional `category` filter, coordinate bounds validation (`lat` -90..90, `lng` -180..180, `radius` 100..50000m)
- [x] **Get place by slug** (`GET /api/places/:slug`, `@Public()`) with approved photos & creator username
- [x] **Update place** (`PATCH /api/places/:id`, creator or `ADMIN` only)
- [ ] **Get place by ID endpoint** (`GET /api/places/:id` — `findById` exists in `PlacesService`, no controller route yet)
- [ ] **Bounding-box map query** (`bbox` filter for map viewport queries, `PROJECT_CONTEXT.md` §9)
- [ ] **Daily place submission rate limit** (enforce `RATE_LIMIT_PLACE_SUBMISSIONS_PER_DAY` from `app.config.ts`)
- [ ] **PostgreSQL full-text / trigram search** (currently uses Prisma `contains` / `ILIKE`)
- [ ] **Update place validation** (validate `categoryId`/`subcategoryId` on `PATCH` and support location updates if permitted)

---

## 5. Storage & Photos (`backend/src/storage/`, `backend/src/photos/`)

- [x] **`StorageService` abstraction** (`upload`, `delete`, `validateFile`)
- [x] **Local disk storage adapter** (`STORAGE_PROVIDER=local`)
- [x] **Upload photo** (`POST /api/places/:placeId/photos`, authenticated):
  - [x] Multipart upload (`photo` field) with `MaxFileSizeValidator` & `FileTypeValidator` (jpeg/png/webp)
  - [x] Place existence & permission check (`APPROVED` place or creator)
  - [x] Image dimension validation (`sharp` metadata vs `maxWidth`/`maxHeight`)
  - [x] WebP thumbnail generation (800px width, `sharp`)
  - [x] Stores photo with `status: 'PENDING'`
- [x] **List approved photos** (`GET /api/places/:placeId/photos`, `@Public()`)
- [ ] **S3 / R2 / Supabase S3-compatible storage adapter** (`STORAGE_PROVIDER=s3` currently throws unconfigured error)
- [ ] **Photo management endpoints** (e.g., delete own pending photo, set primary photo)

---

## 6. Reviews (`backend/src/reviews/`)

- [x] **Create review** (`POST /api/places/:placeId/reviews`, authenticated):
  - [x] Only allowed on `APPROVED` places
  - [x] Enforces 1 review per user per place
  - [x] Validates rating (1–5) and optional comment (max 1000 chars)
  - [x] Server-side recalculation of `averageRating` and `reviewCount` on `Place`
- [x] **List reviews** (`GET /api/places/:placeId/reviews`, `@Public()`, paginated)
- [ ] **Update / delete own review** (with rating recalculation)

---

## 7. Community Check-Ins (`backend/src/check-ins/`)

- [x] **Record check-in** (`POST /api/places/:placeId/check-in`, authenticated):
  - [x] Only allowed on `APPROVED` places
  - [x] Limits to 1 check-in per user per place per day
  - [x] Updates `visitCount` and `recentVisitCount` (within `SIGNAL_TRENDING_WINDOW_DAYS`)
  - [x] Returns aggregate counts only (never exposes individual user/location data)
- [x] **Get aggregate check-in stats** (`GET /api/places/:placeId/check-in/aggregate`, `@Public()`)
- [ ] **Periodic/query-time refresh of `recentVisitCount`** (currently only updates when a new check-in is posted, so old visits don't decay without new activity)

---

## 8. Reports (`backend/src/reports/`) — Partial

- [x] **`CreateReportDto`** (`backend/src/reports/dto/report.dto.ts`)
- [x] **`ReportsService.create()`** (`backend/src/reports/reports.service.ts`) — validates single polymorphic target (`PLACE`/`PHOTO`/`REVIEW`) and prevents duplicate reports from same user
- [ ] **`ReportsController`** (`POST /api/reports`) — **not created yet**
- [ ] **`ReportsModule`** (`reports.module.ts`) — **missing** (imported in `AppModule`)
- [ ] **Verify reported target exists** in DB before creating report

---

## 9. Missing Core Modules (Imported in `AppModule` / Required for V1)

- [ ] **Categories Module** (`src/categories/` — missing; needed for `GET /api/categories` and admin category CRUD)
- [ ] **Users Module** (`src/users/` — missing; needed for user profile, own submissions, etc.)
- [ ] **Admin & Moderation Module** (`src/admin/` — missing; needed for V1 admin dashboard):
  - [ ] `GET /api/admin/places/pending` (and place moderation list)
  - [ ] `PATCH /api/admin/places/:id/approve`, `reject`, `suspend`, `restore` + `ModerationAction` audit logs
  - [ ] `GET /api/admin/photos/pending` & `PATCH /api/admin/photos/:id/approve`, `reject` (plus updating `place.photoCount` & `ModerationAction`)
  - [ ] `GET /api/admin/reports` & report resolution/dismissal + `ModerationAction`
  - [ ] `GET /api/admin/users` & user suspend/restore + `ModerationAction`
- [ ] **Basic Product Analytics** (`PROJECT_CONTEXT.md` §32 — events such as `place_viewed`, `place_submitted`, `place_approved`, `photo_uploaded`, `review_created`, `place_checked_in`, `place_shared`, `search_performed`, `filter_used`)

---

## 10. Automated Testing (`PROJECT_CONTEXT.md` §35)

- [ ] **Unit / Service tests (`*.spec.ts`)** — none exist yet
- [ ] **API / Integration (E2E) tests (`test/`)** — none exist yet:
  - [ ] Auth & role guard tests
  - [ ] Place creation, duplicate detection & approval tests
  - [ ] PostGIS nearby search tests
  - [ ] Photo upload validation tests
  - [ ] Review, check-in & report tests
