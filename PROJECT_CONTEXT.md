# Local Discovery Map — Project Context

## 1. Product Vision

We are building a community-driven local discovery platform initially focused on Kozhikode (Calicut), Kerala, India.

The core problem:

People often visit a city or district and want to discover genuinely interesting local places that are:

* underrated
* not heavily promoted on Instagram/YouTube
* not necessarily famous tourist destinations
* known mainly by local people
* suitable for specific activities such as evening hangouts, peaceful views, rivers, waterfalls, tea shops, sunset locations, photography, family outings, etc.

The product should help users answer:

> "I am here. Where can I go that locals actually recommend?"

The product is NOT intended to initially compete directly with Google Maps.

The primary differentiation is:

**community-discovered local places + real user submissions + photos + reviews + community verification.**

---

# 2. MVP Scope

Build Version 1 only.

Do NOT implement unnecessary advanced features in V1.

V1 must contain:

1. Interactive map
2. Place markers
3. Place details
4. Place categories
5. User place submission
6. Photo upload
7. Reviews/ratings
8. Report functionality
9. Admin moderation
10. Basic search/filtering
11. Basic authentication
12. Community verification signals
13. Responsive web UI

Do NOT implement in V1:

* live chat
* social messaging
* complex recommendation AI
* payment
* advertisements
* advanced gamification
* complex route optimization
* native mobile apps
* real-time tracking
* follower/following system
* influencer features
* complicated notification infrastructure

These may be added later.

---

# 3. Initial Geographic Scope

The initial launch area is:

Kozhikode / Calicut, Kerala, India.

The architecture must NOT hard-code Kozhikode.

It should support future expansion to:

* Malappuram
* Wayanad
* Kannur
* Ernakulam
* Thrissur
* other Kerala districts
* other regions of India

The initial database may contain Kozhikode-focused seed data.

---

# 4. Technology Stack

Use modern stable versions available at project creation.

Target stack:

Frontend:

* Angular 22
* TypeScript
* Angular Signals
* Angular standalone components
* Angular Router
* Reactive Forms
* modern Angular control flow
* SCSS or Tailwind CSS
* MapLibre GL JS 6.x

Backend:

* NestJS 12
* TypeScript
* Node.js current supported LTS
* REST API
* PostgreSQL 18
* PostGIS
* Prisma ORM OR another well-supported PostgreSQL ORM

Important:

Before installing dependencies, verify the currently supported stable versions from their official documentation.

Do not blindly use old tutorials.

---

# 5. Map Technology

Use:

**MapLibre GL JS**

for the interactive map.

Use OpenStreetMap-compatible geographic data.

Do not make the application dependent on Google's Maps SDK.

MapLibre should be isolated behind a frontend map service/component so the map provider can be changed later.

Example conceptual architecture:

Angular
|
v
MapService
|
v
MapLibre GL JS
|
v
Vector/raster tile provider

The application must not hard-code a specific tile provider throughout the codebase.

Create configuration such as:

MAP_STYLE_URL

so the provider can be changed through environment configuration.

Important:

OpenStreetMap is the geographic data source, not necessarily the production tile-hosting provider.

Do not rely on the public OpenStreetMap tile servers for unrestricted production traffic.

---

# 6. Map Requirements

The main page should contain an interactive map.

Users should be able to:

* pan
* zoom
* click markers
* open place preview
* open place details
* filter places
* search places
* see their approximate current location if permission is granted
* submit a place at a map location

Markers should visually represent different categories.

Example:

Nature:
🌊

Food:
☕

Viewpoint:
🌅

Hangout:
👥

Photography:
📸

Water:
💧

Do not use emoji as the final production marker implementation if a better SVG/icon system is available.

Create a reusable marker system.

---

# 7. Place Categories

Initial categories:

## Nature

* waterfall
* river
* lake
* hill
* viewpoint
* forest
* beach
* sunset
* sunrise

## Food

* tea shop
* restaurant
* local food
* scenic food spot
* budget food

## Hangout

* friends
* family
* peaceful
* evening
* night

## Photography

* landscape
* sunset
* portrait
* scenic

The database must support adding categories without changing database schema.

Use a category table or enum abstraction appropriately.

---

# 8. Place Model

A place should contain approximately:

Place:

* id
* name
* slug
* description
* latitude
* longitude
* category
* subcategory
* status
* createdBy
* createdAt
* updatedAt

Possible statuses:

* PENDING
* APPROVED
* REJECTED
* SUSPENDED

Do not permanently delete places when moderation can instead suspend them.

Use soft-delete/status mechanisms where appropriate.

---

# 9. Geographic Data

Use PostGIS.

The place location should be stored using a geographic point.

Example conceptual field:

location GEOGRAPHY(Point, 4326)

Do not store latitude/longitude as the only source of truth if PostGIS can be used properly.

The API should support queries such as:

* places within X kilometers
* nearest places
* places inside a bounding box
* places around a user's location
* places sorted by distance

Example conceptual requirement:

GET /places/nearby?lat=...&lng=...&radius=10000

The backend must validate coordinates.

Latitude:

-90 to +90

Longitude:

-180 to +180

---

# 10. User Authentication

V1 requires basic authentication.

Support:

* registration
* login
* logout
* authenticated user
* admin role

Roles:

USER
ADMIN

Use secure authentication.

Do not store plaintext passwords.

Use password hashing.

Use access tokens appropriately.

Authentication implementation should be isolated so it can later support Google/Apple/social login.

---

# 11. Place Submission

Authenticated users can submit a place.

Submission form:

Name
Description
Category
Subcategory
Location
Photos

The user should be able to:

1. click "Add place"
2. select a location on the map
3. enter details
4. upload one or more images
5. submit

New places should initially have:

PENDING

status.

They should not automatically become publicly visible unless the product configuration explicitly allows it.

---

# 12. Photo System

Users can upload photos for places.

Each photo should contain:

* id
* placeId
* uploadedBy
* imageUrl
* status
* createdAt

Photo status:

* PENDING
* APPROVED
* REJECTED

Reports can be submitted against photos.

Report reasons:

* irrelevant image
* wrong place
* inappropriate
* spam
* advertisement
* duplicate
* misleading

The image itself should not be deleted immediately after a single report.

Reports should enter moderation logic.

---

# 13. Reviews

Users can review approved places.

V1 review structure:

* rating: 1–5
* optional comment
* createdAt
* user
* place

A user should normally be prevented from creating unlimited duplicate reviews for the same place.

Use an appropriate database constraint.

Reviews should support reporting.

Review reports can be handled similarly to photo reports.

---

# 14. Community Verification

The product should distinguish:

"Someone submitted this place"

from:

"People actually visited this place."

V1 can use a simple verification/check-in concept.

A user can mark:

"I visited this place."

Store:

* userId
* placeId
* timestamp
* approximate verification information if appropriate

Do NOT expose a user's exact location to other users.

Do not show individual people's exact live locations.

Instead display aggregate signals.

Examples:

"12 people visited recently"

"37 community visits"

"Community verified"

These are aggregate signals, not claims of absolute safety or quality.

---

# 15. Hotspot Logic

Do not make "5 users = automatically amazing place."

Instead, implement descriptive community signals.

Example:

0–4 verified visits:

New

5+:

Community Verified

20+ recent visits:

Trending

100+ total verified visits:

Popular

These thresholds must be configurable.

Store the underlying counts rather than permanently storing only a label.

Example:

visitCount
recentVisitCount

The frontend can derive the badge.

Admin must be able to override visibility/status.

Avoid calling a place "safe" simply because many people visited.

---

# 16. Place Quality Signals

A place page should show information such as:

⭐ 4.7 average rating

👥 28 community visits

📸 14 photos

🔥 Trending

Do not fabricate numbers.

Do not display a badge unless the backend data supports it.

---

# 17. Search

V1 search should support:

* place name
* category
* subcategory
* nearby search

Examples:

"waterfall"

"tea"

"sunset"

"quiet"

"Kozhikode"

Search should eventually support full-text search.

Do not implement an external search engine unless required.

PostgreSQL full-text/trigram search is sufficient for V1.

---

# 18. Filtering

Map/list filtering:

Category
Distance
Rating
Trending
Recently added

Example:

"Show nature places within 10 km."

The API should perform geographic filtering on the backend.

Do not download every place to the browser and filter thousands of locations client-side.

---

# 19. Place Details Page

Example:

/places/kozhikode/hidden-riverside-spot

Page should contain:

* title
* category
* description
* photos
* rating
* review count
* community visit count
* map
* approximate location
* user reviews
* report option
* "I visited this place"
* share button

SEO-friendly URLs are important.

Use slugs.

---

# 20. Admin Dashboard

V1 requires a simple admin dashboard.

Admin should be able to see:

Pending places
Pending photos
Reported photos
Reported reviews
Reported places
Users

Admin actions:

Approve
Reject
Suspend
Restore

Admin should see:

submission information
creator
photos
coordinates
reports
review count
visit count

Do not expose admin functionality to normal users.

---

# 21. Moderation

Every user-generated item should have moderation state where appropriate.

Potential states:

PENDING
APPROVED
REJECTED
SUSPENDED

Implement a basic audit trail where practical.

For moderation actions, store:

* moderator
* action
* target
* reason
* timestamp

---

# 22. Image Storage

Do not store image binary data directly inside PostgreSQL.

Use object storage.

The architecture should support:

* S3-compatible storage
* Cloudflare R2
* AWS S3
* Supabase Storage

Use an abstraction such as:

StorageService

so the provider can be changed.

For V1 development, a local storage adapter may be used.

Production should use object storage.

Validate:

* MIME type
* file size
* extension
* image dimensions

Generate optimized versions/thumbnails if practical.

---

# 23. API Structure

Use REST.

Example:

POST /auth/register
POST /auth/login

GET /places
GET /places/:id
GET /places/:slug
GET /places/nearby
POST /places
PATCH /places/:id

POST /places/:id/photos
GET /places/:id/photos

POST /places/:id/reviews
GET /places/:id/reviews

POST /places/:id/check-in

POST /reports

Admin:

GET /admin/places/pending
GET /admin/reports
PATCH /admin/places/:id/approve
PATCH /admin/places/:id/reject
PATCH /admin/photos/:id/approve
PATCH /admin/photos/:id/reject

Use consistent API response/error structures.

---

# 24. Backend Architecture

Use modular NestJS architecture.

Suggested modules:

auth
users
places
categories
photos
reviews
checkins
reports
admin
storage

Use:

Controller
Service
Repository/data-access layer

Do not put database queries directly inside controllers.

Keep business logic inside services.

Use DTOs.

Validate request data.

Use global validation.

Use proper HTTP status codes.

---

# 25. Database Architecture

Use PostgreSQL 18 + PostGIS.

Initial entities:

users
roles
places
categories
photos
reviews
checkins
reports
moderation_actions

Relationships should use foreign keys.

Use indexes for:

* location
* slug
* category
* status
* createdAt
* rating where useful

Use spatial indexes for PostGIS queries.

Use unique constraints where appropriate.

Example:

users.email UNIQUE

places.slug UNIQUE

one review per user/place if that is the chosen product rule

---

# 26. Frontend Architecture

Use Angular standalone architecture.

Suggested structure:

src/app/

core/
auth/
guards/
interceptors/
services/

shared/
components/
pipes/
directives/

features/
map/
places/
reviews/
submissions/
reports/
admin/

layout/

Use feature-based architecture.

Avoid one giant component.

Use Angular Signals for local/reactive UI state where appropriate.

Use services for API communication.

Use route-level lazy loading.

---

# 27. UI/UX

The product should feel:

* modern
* local
* friendly
* visual
* mobile-first
* fast

The map should be the main visual element.

Desktop:

Map + side panel/list.

Mobile:

Map + bottom sheet/cards.

Example:

MAP

[🔥 Trending] [🌊 Nature] [☕ Food]

```
    📍
 📍       📍
```

---

Hidden Riverside
⭐ 4.7
👥 28 visits
🔥 Trending
-----------

Avoid excessive UI complexity.

---

# 28. Design Language

Use a clean modern design.

Do not copy Google Maps UI.

Use:

* rounded cards
* subtle shadows
* clear typography
* strong photography
* category chips
* bottom sheets
* responsive layout

Accessibility is required.

Use:

* semantic HTML
* keyboard navigation
* sufficient contrast
* accessible buttons
* alt text for images
* visible focus states

---

# 29. API Security

Implement:

* password hashing
* authentication guards
* role guards
* input validation
* rate limiting where appropriate
* upload validation
* authorization checks
* CORS configuration
* secure HTTP headers

A user must not be able to:

* modify another user's place
* delete another user's review
* access admin APIs
* upload unlimited files
* manipulate visit counts

Never trust client-provided:

* userId
* role
* moderation status
* visit count
* rating aggregation

Derive sensitive values from authenticated backend state.

---

# 30. Anti-Abuse Basics

V1 should include basic protection against:

* spam place submissions
* duplicate places
* fake reviews
* repeated check-ins
* malicious image uploads
* report abuse

Do not attempt sophisticated fraud detection in V1.

Create extension points for future anti-abuse logic.

---

# 31. Duplicate Place Detection

Before creating a new place, check nearby approved/pending places.

For example:

within approximately 50–100 meters.

If a similar place already exists:

show a warning:

"A place already exists nearby. Is this the same location?"

This prevents duplicate submissions.

The exact radius should be configurable.

---

# 32. Analytics

V1 should record basic product analytics.

Events:

place_viewed
place_submitted
place_approved
photo_uploaded
review_created
place_checked_in
place_shared
search_performed
filter_used

Do not collect unnecessary personal information.

Analytics should help answer:

* Which places are viewed?
* Which categories are popular?
* Which places are shared?
* How many submissions become approved?
* How many users return?

---

# 33. SEO

Important because the product is based on discovering places.

Every approved place should have an indexable page.

Example:

/places/kozhikode/secret-riverside-spot

Use:

* title
* description
* canonical URL
* Open Graph metadata
* structured metadata where appropriate

Do not index:

* pending places
* rejected places
* admin pages
* private user information

---

# 34. Environment Configuration

Use environment variables.

Examples:

DATABASE_URL
JWT_SECRET
MAP_STYLE_URL
STORAGE_BUCKET
STORAGE_ENDPOINT
STORAGE_ACCESS_KEY
STORAGE_SECRET_KEY

Never commit secrets.

Provide:

.env.example

---

# 35. Testing

Backend:

* unit tests
* service tests
* API/integration tests

Important tests:

authentication
authorization
place creation
place approval
nearby search
duplicate detection
review creation
check-in
reporting

Frontend:

* component tests for important components
* service tests
* basic routing tests

Do not chase 100% coverage.

Prioritize business-critical logic.

---

# 36. Developer Experience

Use:

* ESLint
* Prettier
* strict TypeScript
* consistent naming
* environment configuration
* meaningful Git commits

Use a monorepo only if it actually improves development.

A simple:

/frontend
/backend

structure is acceptable.

---

# 37. Docker

Provide development Docker support for:

PostgreSQL + PostGIS

Example:

docker-compose.yml

The frontend/backend can run locally while PostgreSQL runs in Docker.

Production deployment can be added later.

---

# 38. Seed Data

Create seed data for Kozhikode.

Do not fabricate real places or coordinates.

Use clearly marked development/demo locations if actual verified data is unavailable.

Seed categories and example users.

---

# 39. Important Product Principle

The platform must distinguish:

FACT:

"18 community check-ins were recorded."

from:

OPINION:

"This is the best place."

The system should primarily surface community signals rather than declare subjective winners.

---

# 40. Future Features — DO NOT IMPLEMENT NOW

Potential V2/V3:

* personalized recommendations
* route generation
* collections
* user profiles
* badges
* contributor reputation
* verified locals
* real-time activity
* offline maps
* mobile apps
* push notifications
* multilingual Malayalam/English
* AI-generated place summaries
* weather information
* crowd prediction
* map heatmaps
* community events

Do not implement these unless explicitly requested.

---

# 41. Agent Development Rules

You are an AI software engineering agent working on this repository.

Before writing code:

1. Inspect the repository.
2. Determine existing architecture.
3. Do not overwrite working code unnecessarily.
4. Check installed versions.
5. Check package compatibility.
6. Create a concise implementation plan.
7. Implement incrementally.
8. Run tests/build/lint after significant changes.
9. Fix errors before moving to the next phase.
10. Do not fabricate APIs or package names.
11. Prefer official documentation for framework APIs.
12. Do not introduce unnecessary dependencies.
13. Explain architectural decisions in code comments only when they are not obvious.

Do not rebuild the entire project if a suitable structure already exists.

---

# 42. Definition of Done for V1

V1 is complete when a new user can:

1. Open the application.
2. See the Kozhikode map.
3. See approved places.
4. Search/filter places.
5. Open a place.
6. See its photos and reviews.
7. Register/login.
8. Submit a new place.
9. Upload a photo.
10. Review a place.
11. Report inappropriate content.
12. Mark that they visited.
13. See community visit information.

An admin can:

1. Login.
2. View pending submissions.
3. Approve/reject places.
4. Moderate photos.
5. Moderate reports.
6. Suspend inappropriate places/users where necessary.

The system must:

* use PostgreSQL/PostGIS
* support geographic queries
* use MapLibre
* have responsive UI
* pass production build
* pass critical automated tests
* contain no hard-coded secrets
* contain no fabricated production data
* provide clear setup instructions

---

# 43. Priority

When making tradeoffs, prioritize:

1. Correctness
2. Security
3. Maintainability
4. User experience
5. Performance
6. Visual polish

Do not sacrifice security or data integrity for visual features.

The goal is a clean foundation that can evolve into a Kerala-wide community discovery platform.
