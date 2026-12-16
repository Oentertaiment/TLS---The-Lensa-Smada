-- CreateEnum
CREATE TYPE "EditorialRole" AS ENUM (
  'Pemimpin Ekskul Jurnalistik',
  'Redaktur',
  'Editor',
  'Reporter',
  'Fotografer',
  'Videografer',
  'Desainer',
  'Anggota tim'
);

-- CreateEnum
CREATE TYPE "AccessLevel" AS ENUM ('SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR');

-- CreateEnum
CREATE TYPE "ArticleStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MultimediaType" AS ENUM ('photo', 'video');

-- CreateEnum
CREATE TYPE "MultimediaStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM (
  'article_cover',
  'article_inline',
  'multimedia_photo',
  'multimedia_video',
  'team_avatar',
  'site_og'
);

-- CreateEnum
CREATE TYPE "ContactMessageStatus" AS ENUM ('NEW', 'READ', 'REPLIED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" VARCHAR(32) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "display_name" VARCHAR(120) NOT NULL,
    "editorial_role" "EditorialRole" NOT NULL,
    "access_level" "AccessLevel" NOT NULL DEFAULT 'CONTRIBUTOR',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "user_agent" VARCHAR(512),
    "ip_address" VARCHAR(64),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(64) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "description" TEXT NOT NULL,
    "accent_label" VARCHAR(80) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "object_key" VARCHAR(512) NOT NULL,
    "public_url" TEXT NOT NULL,
    "thumbnail_key" VARCHAR(512),
    "thumbnail_url" TEXT,
    "og_variant_key" VARCHAR(512),
    "og_variant_url" TEXT,
    "kind" "MediaKind" NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "sha256" VARCHAR(64) NOT NULL,
    "uploaded_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(200) NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "subheadline" VARCHAR(400) NOT NULL,
    "excerpt" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "author_user_id" TEXT,
    "author_name" VARCHAR(120) NOT NULL,
    "author_role" "EditorialRole" NOT NULL,
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMP(3),
    "reading_time_minutes" INTEGER NOT NULL DEFAULT 1,
    "featured_image_id" TEXT,
    "featured_image_alt" VARCHAR(300) NOT NULL DEFAULT '',
    "featured_image_caption" TEXT NOT NULL DEFAULT '',
    "featured_image_credit" VARCHAR(200) NOT NULL DEFAULT '',
    "blocks" JSONB NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "is_breaking" BOOLEAN NOT NULL DEFAULT false,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_editors_pick" BOOLEAN NOT NULL DEFAULT false,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "search_vector" tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('indonesian', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('simple', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('indonesian', coalesce("subheadline", '')), 'B') ||
        setweight(to_tsvector('indonesian', coalesce("excerpt", '')), 'C')
    ) STORED,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_tags" (
    "article_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,

    CONSTRAINT "article_tags_pkey" PRIMARY KEY ("article_id","tag_id")
);

-- CreateTable
CREATE TABLE "multimedia_items" (
    "id" TEXT NOT NULL,
    "type" "MultimediaType" NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "caption" TEXT NOT NULL,
    "documented_at" TIMESTAMP(3) NOT NULL,
    "creator_name" VARCHAR(120) NOT NULL,
    "thumbnail_asset_id" TEXT NOT NULL,
    "media_asset_id" TEXT NOT NULL,
    "alt" VARCHAR(300) NOT NULL,
    "duration" VARCHAR(16),
    "status" "MultimediaStatus" NOT NULL DEFAULT 'DRAFT',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "multimedia_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "editorial_members" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "name" VARCHAR(120) NOT NULL,
    "role" "EditorialRole" NOT NULL,
    "role_description" TEXT NOT NULL,
    "division" VARCHAR(120) NOT NULL,
    "bio" TEXT NOT NULL,
    "photo_asset_id" TEXT NOT NULL,
    "photo_alt" VARCHAR(300) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editorial_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_messages" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(200) NOT NULL,
    "topic" VARCHAR(120),
    "subject" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ContactMessageStatus" NOT NULL DEFAULT 'NEW',
    "ip_hash" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_pages" (
    "slug" VARCHAR(64) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "content_json" JSONB NOT NULL,
    "updated_by_id" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_pages_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "action" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" VARCHAR(64),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE INDEX "users_is_active_idx" ON "users"("is_active");

CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE INDEX "categories_sort_order_idx" ON "categories"("sort_order");

CREATE UNIQUE INDEX "media_assets_object_key_key" ON "media_assets"("object_key");
CREATE INDEX "media_assets_kind_created_at_idx" ON "media_assets"("kind", "created_at" DESC);
CREATE INDEX "media_assets_sha256_idx" ON "media_assets"("sha256");

CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");
CREATE INDEX "articles_status_published_at_idx" ON "articles"("status", "published_at" DESC);
CREATE INDEX "articles_category_id_status_published_at_idx" ON "articles"("category_id", "status", "published_at" DESC);
CREATE INDEX "articles_views_idx" ON "articles"("views" DESC);
CREATE INDEX "articles_deleted_at_idx" ON "articles"("deleted_at");
CREATE INDEX "articles_search_vector_idx" ON "articles" USING GIN ("search_vector");

CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");
CREATE INDEX "article_tags_tag_id_idx" ON "article_tags"("tag_id");

CREATE INDEX "multimedia_items_status_documented_at_idx" ON "multimedia_items"("status", "documented_at" DESC);
CREATE INDEX "multimedia_items_type_status_idx" ON "multimedia_items"("type", "status");
CREATE INDEX "multimedia_items_category_idx" ON "multimedia_items"("category");

CREATE INDEX "editorial_members_is_active_sort_order_idx" ON "editorial_members"("is_active", "sort_order");
CREATE INDEX "editorial_members_role_idx" ON "editorial_members"("role");

CREATE INDEX "contact_messages_status_created_at_idx" ON "contact_messages"("status", "created_at" DESC);

CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at" DESC);
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_id_fkey"
    FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_fkey"
    FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "articles" ADD CONSTRAINT "articles_author_user_id_fkey"
    FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "articles" ADD CONSTRAINT "articles_featured_image_id_fkey"
    FOREIGN KEY ("featured_image_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "article_tags" ADD CONSTRAINT "article_tags_article_id_fkey"
    FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "article_tags" ADD CONSTRAINT "article_tags_tag_id_fkey"
    FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "multimedia_items" ADD CONSTRAINT "multimedia_items_thumbnail_asset_id_fkey"
    FOREIGN KEY ("thumbnail_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "multimedia_items" ADD CONSTRAINT "multimedia_items_media_asset_id_fkey"
    FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "editorial_members" ADD CONSTRAINT "editorial_members_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "editorial_members" ADD CONSTRAINT "editorial_members_photo_asset_id_fkey"
    FOREIGN KEY ("photo_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "site_pages" ADD CONSTRAINT "site_pages_updated_by_id_fkey"
    FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
