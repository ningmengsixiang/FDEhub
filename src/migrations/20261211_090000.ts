import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "member_follows" (
      "id" serial PRIMARY KEY NOT NULL,
      "follower_id" integer NOT NULL,
      "followed_id" integer NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "member_follows_no_self_follow" CHECK ("follower_id" <> "followed_id")
    );

    ALTER TABLE "member_follows"
      ADD CONSTRAINT "member_follows_follower_id_members_id_fk"
      FOREIGN KEY ("follower_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "member_follows"
      ADD CONSTRAINT "member_follows_followed_id_members_id_fk"
      FOREIGN KEY ("followed_id") REFERENCES "public"."members"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE UNIQUE INDEX "member_follows_follower_followed_unique"
      ON "member_follows" USING btree ("follower_id", "followed_id");
    CREATE INDEX "member_follows_followed_idx"
      ON "member_follows" USING btree ("followed_id");
    CREATE INDEX "member_follows_follower_created_at_idx"
      ON "member_follows" USING btree ("follower_id", "created_at");
    CREATE INDEX "member_follows_created_at_idx"
      ON "member_follows" USING btree ("created_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "member_follows" CASCADE;
  `)
}
