import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_courses_level" AS ENUM('beginner', 'intermediate', 'advanced');
    CREATE TYPE "public"."enum_courses_status" AS ENUM('draft', 'in_review', 'approved', 'published', 'offline');
    CREATE TYPE "public"."enum_lessons_lesson_type" AS ENUM('video', 'article', 'external');
    CREATE TYPE "public"."enum_lessons_status" AS ENUM('draft', 'published', 'offline');
    CREATE TYPE "public"."enum_course_enrollments_status" AS ENUM('active', 'completed');

    CREATE TABLE "courses" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar NOT NULL,
      "summary" varchar NOT NULL,
      "description" jsonb,
      "cover_image_id" integer,
      "category_id" integer,
      "instructor_name" varchar,
      "level" "enum_courses_level" DEFAULT 'beginner',
      "duration_minutes" numeric,
      "status" "enum_courses_status" DEFAULT 'draft' NOT NULL,
      "is_free" boolean DEFAULT true NOT NULL,
      "published_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "courses_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "tags_id" integer
    );
    CREATE TABLE "course_sections" (
      "id" serial PRIMARY KEY NOT NULL,
      "course_id" integer NOT NULL,
      "title" varchar NOT NULL,
      "description" varchar,
      "sort_order" numeric DEFAULT 0 NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "lessons" (
      "id" serial PRIMARY KEY NOT NULL,
      "course_id" integer NOT NULL,
      "section_id" integer NOT NULL,
      "title" varchar NOT NULL,
      "summary" varchar,
      "lesson_type" "enum_lessons_lesson_type" NOT NULL,
      "video_asset_id" integer,
      "article_body" jsonb,
      "external_url" varchar,
      "duration_seconds" numeric,
      "sort_order" numeric DEFAULT 0 NOT NULL,
      "is_preview" boolean DEFAULT false,
      "status" "enum_lessons_status" DEFAULT 'draft',
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "course_enrollments" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "course_id" integer NOT NULL,
      "status" "enum_course_enrollments_status" DEFAULT 'active',
      "enrolled_at" timestamp(3) with time zone NOT NULL,
      "completed_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "lesson_progress" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "course_id" integer NOT NULL,
      "lesson_id" integer NOT NULL,
      "position_seconds" numeric DEFAULT 0 NOT NULL,
      "duration_seconds" numeric DEFAULT 0 NOT NULL,
      "progress_percent" numeric DEFAULT 0 NOT NULL,
      "completed_at" timestamp(3) with time zone,
      "last_viewed_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "courses" ADD CONSTRAINT "courses_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "courses" ADD CONSTRAINT "courses_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "course_sections" ADD CONSTRAINT "course_sections_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "lessons" ADD CONSTRAINT "lessons_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "lessons" ADD CONSTRAINT "lessons_section_id_course_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."course_sections"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "lessons" ADD CONSTRAINT "lessons_video_asset_id_media_id_fk" FOREIGN KEY ("video_asset_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "course_enrollments" ADD CONSTRAINT "course_enrollments_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "course_enrollments" ADD CONSTRAINT "course_enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;

    CREATE UNIQUE INDEX "courses_slug_idx" ON "courses" USING btree ("slug");
    CREATE INDEX "courses_cover_image_idx" ON "courses" USING btree ("cover_image_id");
    CREATE INDEX "courses_category_idx" ON "courses" USING btree ("category_id");
    CREATE INDEX "courses_status_idx" ON "courses" USING btree ("status");
    CREATE INDEX "courses_updated_at_idx" ON "courses" USING btree ("updated_at");
    CREATE INDEX "courses_created_at_idx" ON "courses" USING btree ("created_at");
    CREATE INDEX "courses_rels_order_idx" ON "courses_rels" USING btree ("order");
    CREATE INDEX "courses_rels_parent_idx" ON "courses_rels" USING btree ("parent_id");
    CREATE INDEX "courses_rels_path_idx" ON "courses_rels" USING btree ("path");
    CREATE INDEX "courses_rels_tags_id_idx" ON "courses_rels" USING btree ("tags_id");
    CREATE INDEX "course_sections_course_idx" ON "course_sections" USING btree ("course_id");
    CREATE INDEX "course_sections_sort_order_idx" ON "course_sections" USING btree ("sort_order");
    CREATE INDEX "course_sections_updated_at_idx" ON "course_sections" USING btree ("updated_at");
    CREATE INDEX "course_sections_created_at_idx" ON "course_sections" USING btree ("created_at");
    CREATE INDEX "lessons_course_idx" ON "lessons" USING btree ("course_id");
    CREATE INDEX "lessons_section_idx" ON "lessons" USING btree ("section_id");
    CREATE INDEX "lessons_sort_order_idx" ON "lessons" USING btree ("sort_order");
    CREATE INDEX "lessons_updated_at_idx" ON "lessons" USING btree ("updated_at");
    CREATE INDEX "lessons_created_at_idx" ON "lessons" USING btree ("created_at");
    CREATE INDEX "course_enrollments_member_idx" ON "course_enrollments" USING btree ("member_id");
    CREATE INDEX "course_enrollments_course_idx" ON "course_enrollments" USING btree ("course_id");
    CREATE UNIQUE INDEX "course_enrollments_member_course_unique" ON "course_enrollments" USING btree ("member_id", "course_id");
    CREATE INDEX "course_enrollments_updated_at_idx" ON "course_enrollments" USING btree ("updated_at");
    CREATE INDEX "course_enrollments_created_at_idx" ON "course_enrollments" USING btree ("created_at");
    CREATE INDEX "lesson_progress_member_idx" ON "lesson_progress" USING btree ("member_id");
    CREATE INDEX "lesson_progress_course_idx" ON "lesson_progress" USING btree ("course_id");
    CREATE INDEX "lesson_progress_lesson_idx" ON "lesson_progress" USING btree ("lesson_id");
    CREATE UNIQUE INDEX "lesson_progress_member_lesson_unique" ON "lesson_progress" USING btree ("member_id", "lesson_id");
    CREATE INDEX "lesson_progress_updated_at_idx" ON "lesson_progress" USING btree ("updated_at");
    CREATE INDEX "lesson_progress_created_at_idx" ON "lesson_progress" USING btree ("created_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "lesson_progress" CASCADE;
    DROP TABLE IF EXISTS "course_enrollments" CASCADE;
    DROP TABLE IF EXISTS "lessons" CASCADE;
    DROP TABLE IF EXISTS "course_sections" CASCADE;
    DROP TABLE IF EXISTS "courses_rels" CASCADE;
    DROP TABLE IF EXISTS "courses" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_course_enrollments_status";
    DROP TYPE IF EXISTS "public"."enum_lessons_status";
    DROP TYPE IF EXISTS "public"."enum_lessons_lesson_type";
    DROP TYPE IF EXISTS "public"."enum_courses_status";
    DROP TYPE IF EXISTS "public"."enum_courses_level";
  `)
}
