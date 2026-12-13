-- ============================================================
-- Migration: 0001_initial_schema
-- Description: Full initial schema for FindSpot (without PostGIS for local dev)
-- ============================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "PlaceStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');
CREATE TYPE "PhotoStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "ReportTargetType" AS ENUM ('PLACE', 'PHOTO', 'REVIEW');
CREATE TYPE "ReportReason" AS ENUM (
  'IRRELEVANT', 'WRONG_LOCATION', 'INAPPROPRIATE', 'SPAM',
  'ADVERTISEMENT', 'DUPLICATE', 'MISLEADING', 'OTHER'
);
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');
CREATE TYPE "ModerationActionType" AS ENUM ('APPROVE', 'REJECT', 'SUSPEND', 'RESTORE', 'WARN');

-- ─────────────────────────────────────────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "users" (
  "id"            TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "email"         TEXT NOT NULL UNIQUE,
  "username"      TEXT NOT NULL UNIQUE,
  "password_hash" TEXT NOT NULL,
  "role"          "Role" NOT NULL DEFAULT 'USER',
  "is_suspended"  BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "users_email_idx" ON "users"("email");
CREATE INDEX "users_role_idx" ON "users"("role");

-- ─────────────────────────────────────────────────────────────────────────────
-- CATEGORIES
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "categories" (
  "id"          TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name"        TEXT NOT NULL UNIQUE,
  "slug"        TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "icon"        TEXT,
  "color"       TEXT,
  "is_active"   BOOLEAN NOT NULL DEFAULT TRUE,
  "sort_order"  INT NOT NULL DEFAULT 0
);

CREATE INDEX "categories_slug_idx" ON "categories"("slug");
CREATE INDEX "categories_is_active_idx" ON "categories"("is_active");

-- ─────────────────────────────────────────────────────────────────────────────
-- SUBCATEGORIES
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "subcategories" (
  "id"          TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name"        TEXT NOT NULL,
  "slug"        TEXT NOT NULL,
  "category_id" TEXT NOT NULL REFERENCES "categories"("id") ON DELETE CASCADE,
  "is_active"   BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE("category_id", "slug")
);

CREATE INDEX "subcategories_category_id_idx" ON "subcategories"("category_id");

-- ─────────────────────────────────────────────────────────────────────────────
-- PLACES
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "places" (
  "id"                 TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name"               TEXT NOT NULL,
  "slug"               TEXT NOT NULL UNIQUE,
  "description"        TEXT NOT NULL,
  "status"             "PlaceStatus" NOT NULL DEFAULT 'PENDING',
  "category_id"        TEXT NOT NULL REFERENCES "categories"("id"),
  "subcategory_id"     TEXT REFERENCES "subcategories"("id"),
  "created_by_id"      TEXT NOT NULL REFERENCES "users"("id"),
  "latitude"           DOUBLE PRECISION NOT NULL,
  "longitude"          DOUBLE PRECISION NOT NULL,
  "visit_count"        INT NOT NULL DEFAULT 0,
  "recent_visit_count" INT NOT NULL DEFAULT 0,
  "review_count"       INT NOT NULL DEFAULT 0,
  "average_rating"     DOUBLE PRECISION,
  "photo_count"        INT NOT NULL DEFAULT 0,
  "region"             TEXT NOT NULL DEFAULT 'kozhikode',
  "district"           TEXT NOT NULL DEFAULT 'Kozhikode',
  "created_at"         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Standard indexes
CREATE INDEX "places_status_idx" ON "places"("status");
CREATE INDEX "places_category_id_idx" ON "places"("category_id");
CREATE INDEX "places_created_by_id_idx" ON "places"("created_by_id");
CREATE INDEX "places_slug_idx" ON "places"("slug");
CREATE INDEX "places_region_idx" ON "places"("region");
CREATE INDEX "places_created_at_idx" ON "places"("created_at");
CREATE INDEX "places_average_rating_idx" ON "places"("average_rating");

-- ─────────────────────────────────────────────────────────────────────────────
-- PHOTOS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "photos" (
  "id"            TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "place_id"      TEXT NOT NULL REFERENCES "places"("id") ON DELETE CASCADE,
  "uploaded_by_id" TEXT NOT NULL REFERENCES "users"("id"),
  "image_url"     TEXT NOT NULL,
  "thumbnail_url" TEXT,
  "mime_type"     TEXT NOT NULL,
  "size_bytes"    INT NOT NULL,
  "width"         INT,
  "height"        INT,
  "status"        "PhotoStatus" NOT NULL DEFAULT 'PENDING',
  "is_primary"    BOOLEAN NOT NULL DEFAULT FALSE,
  "alt_text"      TEXT,
  "created_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "photos_place_id_status_idx" ON "photos"("place_id", "status");
CREATE INDEX "photos_uploaded_by_id_idx" ON "photos"("uploaded_by_id");

-- ─────────────────────────────────────────────────────────────────────────────
-- REVIEWS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "reviews" (
  "id"         TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "place_id"   TEXT NOT NULL REFERENCES "places"("id") ON DELETE CASCADE,
  "user_id"    TEXT NOT NULL REFERENCES "users"("id"),
  "rating"     SMALLINT NOT NULL CHECK ("rating" BETWEEN 1 AND 5),
  "comment"    TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE("place_id", "user_id")  -- one review per user per place
);

CREATE INDEX "reviews_place_id_idx" ON "reviews"("place_id");
CREATE INDEX "reviews_user_id_idx" ON "reviews"("user_id");
CREATE INDEX "reviews_rating_idx" ON "reviews"("rating");

-- ─────────────────────────────────────────────────────────────────────────────
-- CHECK-INS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "check_ins" (
  "id"         TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "place_id"   TEXT NOT NULL REFERENCES "places"("id") ON DELETE CASCADE,
  "user_id"    TEXT NOT NULL REFERENCES "users"("id"),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "check_ins_place_id_idx" ON "check_ins"("place_id");
CREATE INDEX "check_ins_user_id_idx" ON "check_ins"("user_id");
CREATE INDEX "check_ins_created_at_idx" ON "check_ins"("created_at");

-- ─────────────────────────────────────────────────────────────────────────────
-- REPORTS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "reports" (
  "id"              TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "reported_by_id"  TEXT NOT NULL REFERENCES "users"("id"),
  "target_type"     "ReportTargetType" NOT NULL,
  "reason"          "ReportReason" NOT NULL,
  "description"     TEXT,
  "status"          "ReportStatus" NOT NULL DEFAULT 'OPEN',
  "place_id"        TEXT REFERENCES "places"("id") ON DELETE SET NULL,
  "photo_id"        TEXT REFERENCES "photos"("id") ON DELETE SET NULL,
  "review_id"       TEXT REFERENCES "reviews"("id") ON DELETE SET NULL,
  "created_at"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "reports_status_idx" ON "reports"("status");
CREATE INDEX "reports_target_type_idx" ON "reports"("target_type");
CREATE INDEX "reports_reported_by_id_idx" ON "reports"("reported_by_id");
CREATE INDEX "reports_place_id_idx" ON "reports"("place_id");
CREATE INDEX "reports_photo_id_idx" ON "reports"("photo_id");
CREATE INDEX "reports_review_id_idx" ON "reports"("review_id");

-- ─────────────────────────────────────────────────────────────────────────────
-- MODERATION ACTIONS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE "moderation_actions" (
  "id"           TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "moderator_id" TEXT NOT NULL REFERENCES "users"("id"),
  "action_type"  "ModerationActionType" NOT NULL,
  "reason"       TEXT,
  "notes"        TEXT,
  "place_id"     TEXT REFERENCES "places"("id") ON DELETE SET NULL,
  "photo_id"     TEXT REFERENCES "photos"("id") ON DELETE SET NULL,
  "report_id"    TEXT REFERENCES "reports"("id") ON DELETE SET NULL,
  "user_id"      TEXT REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "moderation_actions_moderator_id_idx" ON "moderation_actions"("moderator_id");
CREATE INDEX "moderation_actions_action_type_idx" ON "moderation_actions"("action_type");
CREATE INDEX "moderation_actions_created_at_idx" ON "moderation_actions"("created_at");