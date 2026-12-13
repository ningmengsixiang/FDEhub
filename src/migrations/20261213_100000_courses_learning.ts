import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_courses_level" AS ENUM('beginner', 'intermediate', 'advanced');
    CREATE TYPE "public"."enum_courses_price_type" AS ENUM('free');
    CREATE TYPE "public"."enum_courses_status" AS ENUM('draft', 'published');
    CREATE TYPE "public"."enum_course_sections_status" AS ENUM('draft', 'published');
    CREATE TYPE "public"."enum_course_lessons_lesson_type" AS ENUM('video', 'article', 'external');
    CREATE TYPE "public"."enum_course_lessons_status" AS ENUM('draft', 'published');
    CREATE TYPE "public"."enum_course_enrollments_status" AS ENUM('active', 'completed');

    CREATE TABLE "courses" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar NOT NULL,
      "summary" varchar NOT NULL,
      "level" "public"."enum_courses_level" DEFAULT 'beginner',
      "instructor_name" varchar,
      "duration_minutes" numeric,
      "cover_image_id" integer,
      "price_type" "public"."enum_courses_price_type" DEFAULT 'free',
      "status" "public"."enum_courses_status" DEFAULT 'draft',
      "published_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "course_sections" (
      "id" serial PRIMARY KEY NOT NULL,
      "course_id" integer NOT NULL,
      "title" varchar NOT NULL,
      "description" varchar,
      "sort_order" numeric DEFAULT 0,
      "status" "public"."enum_course_sections_status" DEFAULT 'draft',
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "course_lessons" (
      "id" serial PRIMARY KEY NOT NULL,
      "course_id" integer NOT NULL,
      "section_id" integer NOT NULL,
      "title" varchar NOT NULL,
      "lesson_type" "public"."enum_course_lessons_lesson_type" NOT NULL,
      "video_url" varchar,
      "external_url" varchar,
      "content" jsonb,
      "duration_minutes" numeric,
      "sort_order" numeric DEFAULT 0,
      "status" "public"."enum_course_lessons_status" DEFAULT 'draft',
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "course_enrollments" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "course_id" integer NOT NULL,
      "status" "public"."enum_course_enrollments_status" DEFAULT 'active',
      "enrolled_at" timestamp(3) with time zone DEFAULT now(),
      "completed_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "lesson_progress" (
      "id" serial PRIMARY KEY NOT NULL,
      "member_id" integer NOT NULL,
      "course_id" integer NOT NULL,
      "lesson_id" integer NOT NULL,
      "progress_percent" numeric DEFAULT 0,
      "completed_at" timestamp(3) with time zone,
      "last_viewed_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "courses" ADD CONSTRAINT "courses_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    ALTER TABLE "course_sections" ADD CONSTRAINT "course_sections_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "course_lessons" ADD CONSTRAINT "course_lessons_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "course_lessons" ADD CONSTRAINT "course_lessons_section_id_course_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."course_sections"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "course_enrollments" ADD CONSTRAINT "course_enrollments_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "course_enrollments" ADD CONSTRAINT "course_enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_course_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."course_lessons"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

    CREATE UNIQUE INDEX "courses_slug_idx" ON "courses" USING btree ("slug");
    CREATE INDEX "courses_cover_image_idx" ON "courses" USING btree ("cover_image_id");
    CREATE INDEX "course_sections_course_idx" ON "course_sections" USING btree ("course_id");
    CREATE INDEX "course_lessons_course_idx" ON "course_lessons" USING btree ("course_id");
    CREATE INDEX "course_lessons_section_idx" ON "course_lessons" USING btree ("section_id");
    CREATE INDEX "course_enrollments_member_idx" ON "course_enrollments" USING btree ("member_id");
    CREATE INDEX "course_enrollments_course_idx" ON "course_enrollments" USING btree ("course_id");
    CREATE UNIQUE INDEX "course_enrollments_member_course_idx" ON "course_enrollments" USING btree ("member_id", "course_id");
    CREATE INDEX "lesson_progress_member_idx" ON "lesson_progress" USING btree ("member_id");
    CREATE INDEX "lesson_progress_course_idx" ON "lesson_progress" USING btree ("course_id");
    CREATE INDEX "lesson_progress_lesson_idx" ON "lesson_progress" USING btree ("lesson_id");
    CREATE UNIQUE INDEX "lesson_progress_member_lesson_idx" ON "lesson_progress" USING btree ("member_id", "lesson_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "lesson_progress";
    DROP TABLE "course_enrollments";
    DROP TABLE "course_lessons";
    DROP TABLE "course_sections";
    DROP TABLE "courses";
    DROP TYPE "public"."enum_course_enrollments_status";
    DROP TYPE "public"."enum_course_lessons_status";
    DROP TYPE "public"."enum_course_lessons_lesson_type";
    DROP TYPE "public"."enum_course_sections_status";
    DROP TYPE "public"."enum_courses_status";
    DROP TYPE "public"."enum_courses_price_type";
    DROP TYPE "public"."enum_courses_level";
  `)
}
