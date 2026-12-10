import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "inquiries" ADD COLUMN "member_id" integer;
    ALTER TABLE "inquiries"
      ADD CONSTRAINT "inquiries_member_id_members_id_fk"
      FOREIGN KEY ("member_id") REFERENCES "public"."members"("id")
      ON DELETE set null ON UPDATE no action;
    CREATE INDEX "inquiries_member_idx"
      ON "inquiries" USING btree ("member_id");
    CREATE INDEX "inquiries_member_created_at_idx"
      ON "inquiries" USING btree ("member_id", "created_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "inquiries_member_created_at_idx";
    DROP INDEX IF EXISTS "inquiries_member_idx";
    ALTER TABLE "inquiries" DROP CONSTRAINT IF EXISTS "inquiries_member_id_members_id_fk";
    ALTER TABLE "inquiries" DROP COLUMN IF EXISTS "member_id";
  `)
}
