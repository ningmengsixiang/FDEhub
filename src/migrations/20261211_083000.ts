import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_community_comments_status" AS ENUM('pending', 'approved', 'rejected', 'hidden');
    CREATE TYPE "public"."enum_community_reports_target_type" AS ENUM('post', 'comment');
    CREATE TYPE "public"."enum_community_reports_reason" AS ENUM('spam', 'harassment', 'privacy', 'copyright', 'misinformation', 'other');
    CREATE TYPE "public"."enum_community_reports_status" AS ENUM('new', 'reviewing', 'resolved', 'dismissed');

    CREATE TABLE "community_post_likes" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "post_id" integer NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "community_comments" (
      "id" serial PRIMARY KEY NOT NULL,
      "post_id" integer NOT NULL,
      "member_id" integer NOT NULL,
      "body" varchar NOT NULL,
      "status" "enum_community_comments_status" DEFAULT 'pending' NOT NULL,
      "moderation_note" varchar,
      "published_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "community_reports" (
      "id" serial PRIMARY KEY NOT NULL,
      "reporter_id" integer NOT NULL,
      "target_type" "enum_community_reports_target_type" NOT NULL,
      "target_id" varchar NOT NULL,
      "reason" "enum_community_reports_reason" NOT NULL,
      "description" varchar,
      "status" "enum_community_reports_status" DEFAULT 'new' NOT NULL,
      "resolution_note" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "community_post_likes"
      ADD CONSTRAINT "community_post_likes_member_id_members_id_fk"
      FOREIGN KEY ("member_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "community_post_likes"
      ADD CONSTRAINT "community_post_likes_post_id_community_posts_id_fk"
      FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "community_comments"
      ADD CONSTRAINT "community_comments_post_id_community_posts_id_fk"
      FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "community_comments"
      ADD CONSTRAINT "community_comments_member_id_members_id_fk"
      FOREIGN KEY ("member_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "community_reports"
      ADD CONSTRAINT "community_reports_reporter_id_members_id_fk"
      FOREIGN KEY ("reporter_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE UNIQUE INDEX "community_post_likes_member_post_unique"
      ON "community_post_likes" USING btree ("member_id", "post_id");
    CREATE INDEX "community_post_likes_post_idx"
      ON "community_post_likes" USING btree ("post_id");
    CREATE INDEX "community_post_likes_member_idx"
      ON "community_post_likes" USING btree ("member_id");
    CREATE INDEX "community_comments_post_created_at_idx"
      ON "community_comments" USING btree ("post_id", "created_at");
    CREATE INDEX "community_comments_member_idx"
      ON "community_comments" USING btree ("member_id");
    CREATE INDEX "community_comments_status_idx"
      ON "community_comments" USING btree ("status");
    CREATE UNIQUE INDEX "community_reports_reporter_target_unique"
      ON "community_reports" USING btree ("reporter_id", "target_type", "target_id");
    CREATE INDEX "community_reports_status_created_at_idx"
      ON "community_reports" USING btree ("status", "created_at");
    CREATE INDEX "community_reports_target_idx"
      ON "community_reports" USING btree ("target_type", "target_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "community_reports" CASCADE;
    DROP TABLE IF EXISTS "community_comments" CASCADE;
    DROP TABLE IF EXISTS "community_post_likes" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_community_reports_status";
    DROP TYPE IF EXISTS "public"."enum_community_reports_reason";
    DROP TYPE IF EXISTS "public"."enum_community_reports_target_type";
    DROP TYPE IF EXISTS "public"."enum_community_comments_status";
  `)
}
