-- CreateEnum
CREATE TYPE "ReactionKind" AS ENUM ('INSPIRATIF', 'BANGGA', 'INFORMATIF');

-- CreateEnum
CREATE TYPE "CommentStatus" AS ENUM ('APPROVED', 'HIDDEN');

-- CreateTable
CREATE TABLE "article_reactions" (
    "id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "kind" "ReactionKind" NOT NULL,
    "voter_hash" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_comments" (
    "id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "author_name" VARCHAR(80) NOT NULL,
    "author_label" VARCHAR(60),
    "body" VARCHAR(1000) NOT NULL,
    "status" "CommentStatus" NOT NULL DEFAULT 'APPROVED',
    "ip_hash" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "article_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "article_reactions_article_id_kind_idx" ON "article_reactions"("article_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "article_reactions_article_id_kind_voter_hash_key" ON "article_reactions"("article_id", "kind", "voter_hash");

-- CreateIndex
CREATE INDEX "article_comments_article_id_status_created_at_idx" ON "article_comments"("article_id", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "article_comments_status_created_at_idx" ON "article_comments"("status", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "article_reactions" ADD CONSTRAINT "article_reactions_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_comments" ADD CONSTRAINT "article_comments_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
