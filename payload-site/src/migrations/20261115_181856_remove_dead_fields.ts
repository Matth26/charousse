import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`stages_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_stages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`slug\` text NOT NULL,
  	\`status\` text DEFAULT 'draft' NOT NULL,
  	\`summary\` text,
  	\`description\` text,
  	\`organizer_id\` integer,
  	\`start_date\` text NOT NULL,
  	\`end_date\` text,
  	\`price\` numeric,
  	\`seo_title\` text,
  	\`seo_description\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`organizer_id\`) REFERENCES \`organizers\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_stages\`("id", "title", "slug", "status", "summary", "description", "organizer_id", "start_date", "end_date", "price", "seo_title", "seo_description", "updated_at", "created_at") SELECT "id", "title", "slug", "status", "summary", "description", "organizer_id", "start_date", "end_date", "price", "seo_title", "seo_description", "updated_at", "created_at" FROM \`stages\`;`)
  await db.run(sql`DROP TABLE \`stages\`;`)
  await db.run(sql`ALTER TABLE \`__new_stages\` RENAME TO \`stages\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE UNIQUE INDEX \`stages_slug_idx\` ON \`stages\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`stages_organizer_idx\` ON \`stages\` (\`organizer_id\`);`)
  await db.run(sql`CREATE INDEX \`stages_updated_at_idx\` ON \`stages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`stages_created_at_idx\` ON \`stages\` (\`created_at\`);`)
  await db.run(sql`ALTER TABLE \`organizers\` DROP COLUMN \`bio\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`stages_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`media_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`stages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`stages_rels_order_idx\` ON \`stages_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`stages_rels_parent_idx\` ON \`stages_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`stages_rels_path_idx\` ON \`stages_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`stages_rels_media_id_idx\` ON \`stages_rels\` (\`media_id\`);`)
  await db.run(sql`ALTER TABLE \`organizers\` ADD \`bio\` text;`)
  await db.run(sql`ALTER TABLE \`stages\` ADD \`main_image_id\` integer REFERENCES media(id);`)
  await db.run(sql`ALTER TABLE \`stages\` ADD \`capacity\` numeric;`)
  await db.run(sql`ALTER TABLE \`stages\` ADD \`enable_online_payment\` integer DEFAULT false;`)
  await db.run(sql`CREATE INDEX \`stages_main_image_idx\` ON \`stages\` (\`main_image_id\`);`)
}
