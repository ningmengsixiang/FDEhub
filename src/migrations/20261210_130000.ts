import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_member_bookmarks_target_type" AS ENUM(
      'content', 'playbooks', 'cases', 'resources', 'community-posts', 'courses'
    );
    CREATE TYPE "public"."enum_member_recent_views_target_type" AS ENUM(
      'content', 'playbooks', 'cases', 'resources', 'community-posts', 'courses'
    );

    CREATE TABLE "member_bookmarks" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "target_type" "enum_member_bookmarks_target_type" NOT NULL,
      "target_id" varchar NOT NULL,
      "target_slug" varchar,
      "title" varchar NOT NULL,
      "summary" varchar,
      "saved_at" timestamp(3) with time zone NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "member_recent_views" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "target_type" "enum_member_recent_views_target_type" NOT NULL,
      "target_id" varchar NOT NULL,
      "target_slug" varchar,
      "title" varchar NOT NULL,
      "summary" varchar,
      "viewed_at" timestamp(3) with time zone NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "member_bookmarks"
      ADD CONSTRAINT "member_bookmarks_member_id_members_id_fk"
      FOREIGN KEY ("member_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "member_recent_views"
      ADD CONSTRAINT "member_recent_views_member_id_members_id_fk"
      FOREIGN KEY ("member_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE UNIQUE INDEX "member_bookmarks_member_target_unique"
      ON "member_bookmarks" USING btree ("member_id", "target_type", "target_id");
    CREATE INDEX "member_bookmarks_member_saved_at_idx"
      ON "member_bookmarks" USING btree ("member_id", "saved_at");
    CREATE INDEX "member_bookmarks_target_idx"
      ON "member_bookmarks" USING btree ("target_type", "target_id");
    CREATE INDEX "member_bookmarks_created_at_idx"
      ON "member_bookmarks" USING btree ("created_at");

    CREATE UNIQUE INDEX "member_recent_views_member_target_unique"
      ON "member_recent_views" USING btree ("member_id", "target_type", "target_id");
    CREATE INDEX "member_recent_views_member_viewed_at_idx"
      ON "member_recent_views" USING btree ("member_id", "viewed_at");
    CREATE INDEX "member_recent_views_target_idx"
      ON "member_recent_views" USING btree ("target_type", "target_id");
    CREATE INDEX "member_recent_views_created_at_idx"
      ON "member_recent_views" USING btree ("created_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "member_recent_views" CASCADE;
    DROP TABLE IF EXISTS "member_bookmarks" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_member_recent_views_target_type";
    DROP TYPE IF EXISTS "public"."enum_member_bookmarks_target_type";
  `)
}
