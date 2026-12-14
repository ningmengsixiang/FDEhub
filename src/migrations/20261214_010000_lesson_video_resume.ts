import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "lesson_progress"
      ADD COLUMN "last_position_seconds" numeric DEFAULT 0,
      ADD COLUMN "duration_seconds" numeric;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "lesson_progress"
      DROP COLUMN "duration_seconds",
      DROP COLUMN "last_position_seconds";
  `)
}
