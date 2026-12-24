import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_pages_blocks_access_guide\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`intro\` text NOT NULL,
  	\`destination\` text NOT NULL,
  	\`waze_url\` text NOT NULL,
  	\`google_maps_url\` text NOT NULL,
  	\`warning_title\` text,
  	\`warning_body\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_pages_blocks_access_guide\`("_order", "_parent_id", "_path", "id", "intro", "destination", "waze_url", "google_maps_url", "warning_title", "warning_body", "block_name") SELECT "_order", "_parent_id", "_path", "id", "intro", "destination", "waze_url", "google_maps_url", "warning_title", "warning_body", "block_name" FROM \`pages_blocks_access_guide\`;`)
  await db.run(sql`DROP TABLE \`pages_blocks_access_guide\`;`)
  await db.run(sql`ALTER TABLE \`__new_pages_blocks_access_guide\` RENAME TO \`pages_blocks_access_guide\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`pages_blocks_access_guide_order_idx\` ON \`pages_blocks_access_guide\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`pages_blocks_access_guide_parent_id_idx\` ON \`pages_blocks_access_guide\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`pages_blocks_access_guide_path_idx\` ON \`pages_blocks_access_guide\` (\`_path\`);`)
  await db.run(sql`ALTER TABLE \`users\` ADD \`reset_password_requested_at\` text;`)
  // Ajoutee a la main : champ _objectKey du plugin R2 (Payload 3.90), actif
  // uniquement en production, donc absent du diff genere en local.
  await db.run(sql`ALTER TABLE \`media\` ADD \`_object_key\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_pages_blocks_access_guide\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`intro\` text NOT NULL,
  	\`destination\` text NOT NULL,
  	\`waze_url\` text NOT NULL,
  	\`google_maps_url\` text NOT NULL,
  	\`warning_title\` text NOT NULL,
  	\`warning_body\` text NOT NULL,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_pages_blocks_access_guide\`("_order", "_parent_id", "_path", "id", "intro", "destination", "waze_url", "google_maps_url", "warning_title", "warning_body", "block_name") SELECT "_order", "_parent_id", "_path", "id", "intro", "destination", "waze_url", "google_maps_url", "warning_title", "warning_body", "block_name" FROM \`pages_blocks_access_guide\`;`)
  await db.run(sql`DROP TABLE \`pages_blocks_access_guide\`;`)
  await db.run(sql`ALTER TABLE \`__new_pages_blocks_access_guide\` RENAME TO \`pages_blocks_access_guide\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`pages_blocks_access_guide_order_idx\` ON \`pages_blocks_access_guide\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`pages_blocks_access_guide_parent_id_idx\` ON \`pages_blocks_access_guide\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`pages_blocks_access_guide_path_idx\` ON \`pages_blocks_access_guide\` (\`_path\`);`)
  await db.run(sql`ALTER TABLE \`users\` DROP COLUMN \`reset_password_requested_at\`;`)
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`_object_key\`;`)
}
