# FindSpot — Feature-Based Development Checklist

> **Purpose**: Incremental feature development with clear DB / Backend / Frontend separation.
> Each feature can be built, tested, and verified independently before moving to the next.

---

## Legend

- ✅ **Done** — implemented, tested, working
- 🔄 **In Progress** — currently being built
- ⬜ **Pending** — not started
- 🔒 **Blocked** — depends on another task
- 🧪 **Needs Test** — implementation done, needs verification

---

## Feature 0: Foundation & Infrastructure

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | PostgreSQL + PostGIS via Docker | ✅ | `docker-compose.yml` exists |
| **DB** | Prisma schema with enums, models, indexes | ✅ | `backend/prisma/schema.prisma` |
| **DB** | Initial migration with PostGIS extension, triggers, GIST index | ✅ | `prisma/migrations/0001_initial_schema` |
| **DB** | Seed data (categories, subcategories, demo users, demo places) | ✅ | `prisma/seed.ts` |
| **BE** | NestJS 12 + TypeScript strict setup | ✅ | `package.json`, `tsconfig.json` |
| **BE** | Global config (`app.config.ts`) with validation | ✅ | Centralized env access |
| **BE** | Global security: helmet, CORS, ValidationPipe, `/api` prefix | ✅ | `main.ts` |
| **BE** | Global rate limiting (ThrottlerModule) | ✅ | 120 req/min/IP |
| **BE** | Swagger docs at `/api/docs` (non-prod) | ✅ | |
| **BE** | PrismaModule / PrismaService | ✅ | |
| **BE** | Static file serving for local uploads (`/uploads`) | ⬜ | Needed when `STORAGE_PROVIDER=local` |
| **BE** | Consistent API response wrapper + global exception filter | ⬜ | Per PROJECT_CONTEXT §23 |
| **BE** | ESLint + Prettier config | ⬜ | |
| **FE** | Angular 22 + TypeScript + Signals + Standalone | ⬜ | Frontend not scaffolded yet |
| **FE** | Tailwind CSS or SCSS setup | ⬜ | |
| **FE** | MapLibre GL JS 6.x integration (via MapService) | ⬜ | |
| **FE** | Environment config (MAP_STYLE_URL, API_BASE_URL) | ⬜ | |
| **FE** | Core layout: map + side panel (desktop) / bottom sheet (mobile) | ⬜ | |
| **FE** | Shared UI components (Button, Card, Chip, Input, Modal, etc.) | ⬜ | |
| **FE** | Auth interceptors, guards, route protection | ⬜ | |

---

## Feature 1: Authentication & User Management

> **Endpoints**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/users/me`, `PATCH /api/users/me`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `User` model (email, username, passwordHash, role, isSuspended) | ✅ | |
| **DB** | Unique indexes on email, username | ✅ | |
| **BE** | AuthModule with JWT strategy | ✅ | `backend/src/auth/` |
| **BE** | Register: bcrypt (12 rounds), forces `Role.USER`, rate-limited 5/min/IP | ✅ | |
| **BE** | Login: constant-time check, blocks suspended users, rate-limited 10/min/IP | ✅ | |
| **BE** | JWT access tokens + `@Public()` / `@Roles()` / `@CurrentUser()` decorators | ✅ | |
| **BE** | Global `JwtAuthGuard` + `RolesGuard` as `APP_GUARD` | ✅ | |
| **BE** | `GET /api/auth/me` — return current user profile | ⬜ | Missing |
| **BE** | `POST /api/auth/logout` — token blacklist or client-side only | ⬜ | Missing |
| **BE** | `UsersModule` — `GET /api/users/me`, `PATCH /api/users/me` (profile update) | ⬜ | **Module missing** (imported in AppModule) |
| **BE** | `UsersModule` — `GET /api/users/:id/submissions` (user's places) | ⬜ | |
| **BE** | Password reset flow (email token) | ⬜ | V2 |
| **BE** | Social login (Google/Apple) abstraction | ⬜ | V2 |
| **FE** | AuthService (token storage, refresh, logout) | ⬜ | |
| **FE** | Register page + form validation | ⬜ | |
| **FE** | Login page + form validation | ⬜ | |
| **FE** | Protected route guard | ⬜ | |
| **FE** | User profile page (edit username, change password) | ⬜ | |
| **FE** | Header with user avatar, dropdown (profile, logout) | ⬜ | |

---

## Feature 2: Categories & Subcategories

> **Endpoints**: `GET /api/categories`, `GET /api/categories/:id`, `GET /api/categories/:id/subcategories`, Admin: `POST/PATCH/DELETE /api/admin/categories`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `Category` model (name, slug, description, icon, color, isActive, sortOrder) | ✅ | |
| **DB** | `Subcategory` model (name, slug, categoryId, isActive) | ✅ | |
| **DB** | Unique indexes, FK to Category | ✅ | |
| **BE** | `CategoriesModule` — **MISSING** (imported in AppModule) | 🔒 | Blocked: module doesn't exist |
| **BE** | `GET /api/categories` — list active categories with subcategories | ⬜ | Public |
| **BE** | `GET /api/categories/:id` — single category detail | ⬜ | Public |
| **BE** | Admin: CRUD for categories/subcategories | ⬜ | Requires AdminModule |
| **FE** | Category chips for map filtering | ⬜ | |
| **FE** | Category selector in place submission form | ⬜ | |
| **FE** | Category icons/colors from API (not hardcoded) | ⬜ | |

---

## Feature 3: Places — Core CRUD & Geospatial Search

> **Endpoints**: `POST /api/places`, `GET /api/places`, `GET /api/places/nearby`, `GET /api/places/:slug`, `GET /api/places/:id`, `PATCH /api/places/:id`, `DELETE /api/places/:id` (soft → SUSPENDED)

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `Place` model with PostGIS `GEOGRAPHY(Point, 4326)` | ✅ | |
| **DB** | Trigger syncing `latitude`/`longitude` → `location` | ✅ | |
| **DB** | Spatial GIST index on `location` | ✅ | |
| **DB** | Indexes: status, category, slug, region, createdAt, averageRating | ✅ | |
| **BE** | `PlacesModule` | ✅ | `backend/src/places/` |
| **BE** | `POST /api/places` — create with duplicate detection (ST_DWithin) | ✅ | Returns 409 with nearby places |
| **BE** | `GET /api/places` — paginated, filters (region, category, subcategory, signal, search), sorting | ✅ | Public, only APPROVED |
| **BE** | `GET /api/places/nearby` — PostGIS ST_DWithin + ST_Distance, coord validation | ✅ | Public |
| **BE** | `GET /api/places/:slug` — place detail with approved photos, creator | ✅ | Public |
| **BE** | `PATCH /api/places/:id` — creator or ADMIN only | ✅ | |
| **BE** | `GET /api/places/:id` — by ID (service exists, no controller route) | 🔄 | Service has `findById`, needs route |
| **BE** | Bounding-box query (`bbox` filter for map viewport) | ⬜ | Per PROJECT_CONTEXT §9 |
| **BE** | Daily submission rate limit (enforce `RATE_LIMIT_PLACE_SUBMISSIONS_PER_DAY`) | ⬜ | Config exists, not enforced |
| **BE** | Full-text / trigram search (PostgreSQL) | ⬜ | Currently ILIKE only |
| **BE** | `PATCH` validation for categoryId/subcategoryId + location updates | ⬜ | |
| **BE** | Soft-delete → status `SUSPENDED` (no hard delete) | ⬜ | |
| **FE** | MapService (MapLibre wrapper) | ⬜ | |
| **FE** | Place markers by category (SVG icons, not emoji) | ⬜ | |
| **FE** | Map: pan, zoom, click marker → place preview card | ⬜ | |
| **FE** | Place list sidebar / bottom sheet | ⬜ | |
| **FE** | Search bar (name, category, "near me") | ⬜ | |
| **FE** | Filter chips: category, distance, rating, trending, recent | ⬜ | |
| **FE** | "Add Place" flow: click map → select location → form → submit | ⬜ | |
| **FE** | Place detail page (`/places/:slug`) | ⬜ | SEO-friendly |
| **FE** | Responsive: desktop side panel, mobile bottom sheet | ⬜ | |

---

## Feature 4: Photos — Upload, Thumbnails, Moderation

> **Endpoints**: `POST /api/places/:placeId/photos`, `GET /api/places/:placeId/photos`, `DELETE /api/photos/:id` (own pending), `PATCH /api/admin/photos/:id/approve|reject`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `Photo` model (imageUrl, thumbnailUrl, mimeType, size, dimensions, status, isPrimary, altText) | ✅ | |
| **DB** | Indexes on placeId+status, uploadedById | ✅ | |
| **BE** | `StorageService` abstraction (upload, delete, validateFile) | ✅ | |
| **BE** | Local disk adapter (`STORAGE_PROVIDER=local`) | ✅ | |
| **BE** | `PhotosModule` | ✅ | `backend/src/photos/` |
| **BE** | `POST /api/places/:placeId/photos` — multipart, validation (type, size, dimensions), WebP thumbnail (800px), status=PENDING | ✅ | |
| **BE** | `GET /api/places/:placeId/photos` — approved only, public | ✅ | |
| **BE** | S3 / R2 / Supabase adapter (`STORAGE_PROVIDER=s3`) | ⬜ | Throws unconfigured error |
| **BE** | Delete own pending photo | ⬜ | |
| **BE** | Set primary photo | ⬜ | |
| **BE** | Admin: approve/reject photo → update place.photoCount + ModerationAction | ⬜ | Requires AdminModule |
| **FE** | Image upload component (drag-drop, preview, progress) | ⬜ | |
| **FE** | Photo gallery on place detail page | ⬜ | |
| **FE** | Thumbnail display in map preview cards | ⬜ | |
| **FE** | Image compression on client before upload (optional) | ⬜ | |

---

## Feature 5: Reviews & Ratings

> **Endpoints**: `POST /api/places/:placeId/reviews`, `GET /api/places/:placeId/reviews`, `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `Review` model (rating 1-5, comment, unique placeId+userId) | ✅ | |
| **DB** | Indexes on placeId, userId, rating | ✅ | |
| **BE** | `ReviewsModule` | ✅ | `backend/src/reviews/` |
| **BE** | `POST /api/places/:placeId/reviews` — only APPROVED places, 1 per user, recalc averageRating/reviewCount | ✅ | |
| **BE** | `GET /api/places/:placeId/reviews` — paginated, public | ✅ | |
| **BE** | `PATCH /api/reviews/:id` — own review, recalc aggregates | ⬜ | |
| **BE** | `DELETE /api/reviews/:id` — own review, recalc aggregates | ⬜ | |
| **FE** | Review form (stars + optional comment) | ⬜ | |
| **FE** | Review list on place detail page | ⬜ | |
| **FE** | Aggregate rating display (stars + count) | ⬜ | |
| **FE** | Edit/delete own review | ⬜ | |

---

## Feature 6: Community Check-Ins (Verification Signals)

> **Endpoints**: `POST /api/places/:placeId/check-in`, `GET /api/places/:placeId/check-in/aggregate`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `CheckIn` model (placeId, userId, createdAt) | ✅ | |
| **DB** | Indexes on placeId, userId, createdAt | ✅ | |
| **BE** | `CheckInsModule` | ✅ | `backend/src/check-ins/` |
| **BE** | `POST /api/places/:placeId/check-in` — only APPROVED, 1/day/user/place, updates visitCount + recentVisitCount | ✅ | |
| **BE** | `GET /api/places/:placeId/check-in/aggregate` — public, returns counts only | ✅ | |
| **BE** | Periodic decay of `recentVisitCount` (scheduled job or query-time) | ⬜ | Currently only increments |
| **FE** | "I visited this place" button on place detail | ⬜ | |
| **FE** | Community signal badges: New / Community Verified / Trending / Popular | ⬜ | Derived from thresholds in config |
| **FE** | Visit count display ("28 community visits") | ⬜ | |

---

## Feature 7: Reports & Moderation Queue

> **Endpoints**: `POST /api/reports`, `GET /api/admin/reports`, `PATCH /api/admin/reports/:id/resolve|dismiss`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | `Report` model (polymorphic: placeId/photoId/reviewId, reason, status) | ✅ | |
| **DB** | `ModerationAction` audit trail | ✅ | |
| **DB** | Indexes on status, targetType, reportedById, placeId, photoId, reviewId | ✅ | |
| **BE** | `CreateReportDto` | ✅ | `backend/src/reports/dto/report.dto.ts` |
| **BE** | `ReportsService.create()` — validates target, prevents duplicate reports | ✅ | |
| **BE** | `ReportsController` — **MISSING** | 🔒 | Module imported but controller missing |
| **BE** | `ReportsModule` — **MISSING** | 🔒 | Imported in AppModule but doesn't exist |
| **BE** | Verify reported target exists before creating report | ⬜ | |
| **BE** | Admin: list reports (filter by status, targetType) | ⬜ | Requires AdminModule |
| **BE** | Admin: resolve/dismiss report + ModerationAction | ⬜ | Requires AdminModule |
| **FE** | Report button on place/photo/review (modal with reasons) | ⬜ | |
| **FE** | Admin reports dashboard | ⬜ | |

---

## Feature 8: Admin Dashboard & Moderation

> **Endpoints**: `GET /api/admin/places/pending`, `PATCH /api/admin/places/:id/approve|reject|suspend|restore`, `GET /api/admin/photos/pending`, `PATCH /api/admin/photos/:id/approve|reject`, `GET /api/admin/reports`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/suspend|restore`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | All models support status transitions + ModerationAction audit | ✅ | |
| **BE** | `AdminModule` — **MISSING** (imported in AppModule) | 🔒 | Blocked: module doesn't exist |
| **BE** | `GET /api/admin/places/pending` — paginated, with submission info, creator, photos, coords, reports, counts | ⬜ | |
| **BE** | `PATCH /api/admin/places/:id/approve` — status→APPROVED, ModerationAction | ⬜ | |
| **BE** | `PATCH /api/admin/places/:id/reject` — status→REJECTED, ModerationAction | ⬜ | |
| **BE** | `PATCH /api/admin/places/:id/suspend` — status→SUSPENDED, ModerationAction | ⬜ | |
| **BE** | `PATCH /api/admin/places/:id/restore` — status→PENDING/APPROVED, ModerationAction | ⬜ | |
| **BE** | `GET /api/admin/photos/pending` + approve/reject → update place.photoCount | ⬜ | |
| **BE** | `GET /api/admin/reports` + resolve/dismiss + ModerationAction | ⬜ | |
| **BE** | `GET /api/admin/users` + suspend/restore + ModerationAction | ⬜ | |
| **FE** | Admin login (role guard) | ⬜ | |
| **FE** | Admin layout (sidebar nav) | ⬜ | |
| **FE** | Places moderation queue (table with actions) | ⬜ | |
| **FE** | Photos moderation queue | ⬜ | |
| **FE** | Reports dashboard | ⬜ | |
| **FE** | User management table | ⬜ | |

---

## Feature 9: Product Analytics (Basic Events)

> **Events**: `place_viewed`, `place_submitted`, `place_approved`, `photo_uploaded`, `review_created`, `place_checked_in`, `place_shared`, `search_performed`, `filter_used`

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **DB** | Analytics event table (optional — can use external service) | ⬜ | V1: simple logging or DB table |
| **BE** | AnalyticsService (emit events) | ⬜ | |
| **BE** | Middleware/interceptor for automatic events (place_viewed, etc.) | ⬜ | |
| **BE** | Admin: basic analytics dashboard (counts by event type, date) | ⬜ | V2 |
| **FE** | Emit events from key user actions | ⬜ | |

---

## Feature 10: SEO & Public Place Pages

> **Route**: `/places/:region/:slug` (e.g., `/places/kozhikode/hidden-riverside-spot`)

| Component | Task | Status | Notes |
|-----------|------|--------|-------|
| **BE** | `GET /api/places/:slug` returns all data needed for SEO | ✅ | |
| **BE** | Ensure only APPROVED places are indexable | ⬜ | |
| **FE** | Place detail page with SSR/pre-rendering (Angular Universal or static generation) | ⬜ | |
| **FE** | Meta tags: title, description, canonical, Open Graph, structured data (JSON-LD) | ⬜ | |
| **FE** | Sitemap generation | ⬜ | |

---

## Development Workflow

### Per-Feature Cycle

```
1. Pick next feature from this checklist
2. Create/update DB schema (Prisma migration) → `npm run db:migrate:dev`
3. Implement Backend: Module, Service, Controller, DTOs, Guards
4. Test API manually (Swagger at /api/docs) or write integration tests
5. Implement Frontend: Components, Services, Pages, Routing
6. Test in browser (dev server + backend)
7. Mark feature ✅ in this checklist
8. Commit with clear message: "feat(auth): add login/logout endpoints"
```

### Current Priority Order (Dependencies Resolved)

| Order | Feature | Blockers |
|-------|---------|----------|
| 1 | **Categories Module** | Required by Places (categoryId FK) |
| 2 | **Users Module** | Required for profile, submissions |
| 3 | **Reports Module + Controller** | Required for reporting flow |
| 4 | **Admin Module** | Depends on Users, Reports, Categories |
| 5 | **Places: missing endpoints** (by-id, bbox, rate limit, full-text) | None |
| 6 | **Photos: S3 adapter + management endpoints** | None |
| 7 | **Reviews: update/delete own** | None |
| 8 | **Check-ins: recentVisitCount decay** | None |
| 9 | **Frontend scaffold + Map + Auth UI** | Backend auth done |
| 10 | **Frontend: Places map/list/detail/submit** | Backend places done |
| 11 | **Frontend: Photos, Reviews, Check-ins, Reports** | Backend done |
| 12 | **Frontend: Admin Dashboard** | Backend admin done |
| 13 | **SEO + Analytics** | All above done |

---

## Quick Commands Reference

```bash
# Backend
cd backend
npm run start:dev          # Dev server with watch
npm run db:migrate:dev     # Create + apply migration
npm run db:seed            # Seed demo data
npm run db:studio          # Prisma Studio UI
npm run build              # Production build
npm run lint               # ESLint + fix
npm run test               # Unit tests
npm run test:e2e           # E2E tests

# Database (from backend/)
npx prisma migrate dev --name <migration_name>
npx prisma generate
npx prisma db push         # Quick sync (dev only)

# Docker
docker-compose up -d       # Start PostGIS
docker-compose down -v     # Stop + wipe volumes
```

---

## Notes for AI Agent

- **Never** commit secrets. Use `.env.example` as template.
- **Always** run `npm run build` and `npm run lint` after significant changes.
- **Prefer** editing existing files over creating new ones when structure exists.
- **Reference** `PROJECT_CONTEXT.md` for product requirements and `BACKEND_CHECKLIST.md` for backend audit details.
- **Update this checklist** after completing each task so progress is tracked.