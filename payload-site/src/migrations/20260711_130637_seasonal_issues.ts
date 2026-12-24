import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`seasonal_issues_blocks_text_section\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`content\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_text_section_order_idx\` ON \`seasonal_issues_blocks_text_section\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_text_section_parent_id_idx\` ON \`seasonal_issues_blocks_text_section\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_text_section_path_idx\` ON \`seasonal_issues_blocks_text_section\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`seasonal_issues_blocks_image\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`image_id\` integer,
  	\`caption\` text,
  	\`link\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_image_order_idx\` ON \`seasonal_issues_blocks_image\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_image_parent_id_idx\` ON \`seasonal_issues_blocks_image\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_image_path_idx\` ON \`seasonal_issues_blocks_image\` (\`_path\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_image_image_idx\` ON \`seasonal_issues_blocks_image\` (\`image_id\`);`)
  await db.run(sql`CREATE TABLE \`seasonal_issues_blocks_quote\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`quote\` text,
  	\`source\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_quote_order_idx\` ON \`seasonal_issues_blocks_quote\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_quote_parent_id_idx\` ON \`seasonal_issues_blocks_quote\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_quote_path_idx\` ON \`seasonal_issues_blocks_quote\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`seasonal_issues_blocks_call_to_action\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`label\` text,
  	\`url\` text,
  	\`variant\` text DEFAULT 'primary',
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_call_to_action_order_idx\` ON \`seasonal_issues_blocks_call_to_action\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_call_to_action_parent_id_idx\` ON \`seasonal_issues_blocks_call_to_action\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_call_to_action_path_idx\` ON \`seasonal_issues_blocks_call_to_action\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`seasonal_issues_blocks_divider\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_divider_order_idx\` ON \`seasonal_issues_blocks_divider\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_divider_parent_id_idx\` ON \`seasonal_issues_blocks_divider\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_blocks_divider_path_idx\` ON \`seasonal_issues_blocks_divider\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`seasonal_issues\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text,
  	\`season\` text,
  	\`year\` numeric,
  	\`publication_date\` text,
  	\`slug\` text,
  	\`excerpt\` text,
  	\`hero_image_id\` integer,
  	\`hero_image_position\` text,
  	\`email_subject\` text,
  	\`email_preview_text\` text,
  	\`email_intro\` text,
  	\`email_web_link_label\` text DEFAULT 'Lire cette rubrique sur le site',
  	\`brevo_campaign_id\` numeric,
  	\`brevo_campaign_status\` text,
  	\`brevo_sync_state\` text DEFAULT 'never',
  	\`brevo_synced_at\` text,
  	\`brevo_content_hash\` text,
  	\`brevo_last_error\` text,
  	\`brevo_sync_lock_at\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`hero_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`seasonal_issues_slug_idx\` ON \`seasonal_issues\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_hero_image_idx\` ON \`seasonal_issues\` (\`hero_image_id\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_updated_at_idx\` ON \`seasonal_issues\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues_created_at_idx\` ON \`seasonal_issues\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`seasonal_issues__status_idx\` ON \`seasonal_issues\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_seasonal_issues_v_blocks_text_section\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`content\` text,
  	\`_uuid\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_seasonal_issues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_text_section_order_idx\` ON \`_seasonal_issues_v_blocks_text_section\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_text_section_parent_id_idx\` ON \`_seasonal_issues_v_blocks_text_section\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_text_section_path_idx\` ON \`_seasonal_issues_v_blocks_text_section\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`_seasonal_issues_v_blocks_image\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`image_id\` integer,
  	\`caption\` text,
  	\`link\` text,
  	\`_uuid\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_seasonal_issues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_image_order_idx\` ON \`_seasonal_issues_v_blocks_image\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_image_parent_id_idx\` ON \`_seasonal_issues_v_blocks_image\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_image_path_idx\` ON \`_seasonal_issues_v_blocks_image\` (\`_path\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_image_image_idx\` ON \`_seasonal_issues_v_blocks_image\` (\`image_id\`);`)
  await db.run(sql`CREATE TABLE \`_seasonal_issues_v_blocks_quote\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`quote\` text,
  	\`source\` text,
  	\`_uuid\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_seasonal_issues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_quote_order_idx\` ON \`_seasonal_issues_v_blocks_quote\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_quote_parent_id_idx\` ON \`_seasonal_issues_v_blocks_quote\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_quote_path_idx\` ON \`_seasonal_issues_v_blocks_quote\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`_seasonal_issues_v_blocks_call_to_action\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`label\` text,
  	\`url\` text,
  	\`variant\` text DEFAULT 'primary',
  	\`_uuid\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_seasonal_issues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_call_to_action_order_idx\` ON \`_seasonal_issues_v_blocks_call_to_action\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_call_to_action_parent_id_idx\` ON \`_seasonal_issues_v_blocks_call_to_action\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_call_to_action_path_idx\` ON \`_seasonal_issues_v_blocks_call_to_action\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`_seasonal_issues_v_blocks_divider\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`_path\` text NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_uuid\` text,
  	\`block_name\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_seasonal_issues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_divider_order_idx\` ON \`_seasonal_issues_v_blocks_divider\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_divider_parent_id_idx\` ON \`_seasonal_issues_v_blocks_divider\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_blocks_divider_path_idx\` ON \`_seasonal_issues_v_blocks_divider\` (\`_path\`);`)
  await db.run(sql`CREATE TABLE \`_seasonal_issues_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_title\` text,
  	\`version_season\` text,
  	\`version_year\` numeric,
  	\`version_publication_date\` text,
  	\`version_slug\` text,
  	\`version_excerpt\` text,
  	\`version_hero_image_id\` integer,
  	\`version_hero_image_position\` text,
  	\`version_email_subject\` text,
  	\`version_email_preview_text\` text,
  	\`version_email_intro\` text,
  	\`version_email_web_link_label\` text DEFAULT 'Lire cette rubrique sur le site',
  	\`version_brevo_campaign_id\` numeric,
  	\`version_brevo_campaign_status\` text,
  	\`version_brevo_sync_state\` text DEFAULT 'never',
  	\`version_brevo_synced_at\` text,
  	\`version_brevo_content_hash\` text,
  	\`version_brevo_last_error\` text,
  	\`version_brevo_sync_lock_at\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	\`autosave\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_hero_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_parent_idx\` ON \`_seasonal_issues_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_version_version_slug_idx\` ON \`_seasonal_issues_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_version_version_hero_image_idx\` ON \`_seasonal_issues_v\` (\`version_hero_image_id\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_version_version_updated_at_idx\` ON \`_seasonal_issues_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_version_version_created_at_idx\` ON \`_seasonal_issues_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_version_version__status_idx\` ON \`_seasonal_issues_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_created_at_idx\` ON \`_seasonal_issues_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_updated_at_idx\` ON \`_seasonal_issues_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_latest_idx\` ON \`_seasonal_issues_v\` (\`latest\`);`)
  await db.run(sql`CREATE INDEX \`_seasonal_issues_v_autosave_idx\` ON \`_seasonal_issues_v\` (\`autosave\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`seasonal_issues_id\` integer REFERENCES seasonal_issues(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_seasonal_issues_id_idx\` ON \`payload_locked_documents_rels\` (\`seasonal_issues_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`seasonal_issues_blocks_text_section\`;`)
  await db.run(sql`DROP TABLE \`seasonal_issues_blocks_image\`;`)
  await db.run(sql`DROP TABLE \`seasonal_issues_blocks_quote\`;`)
  await db.run(sql`DROP TABLE \`seasonal_issues_blocks_call_to_action\`;`)
  await db.run(sql`DROP TABLE \`seasonal_issues_blocks_divider\`;`)
  await db.run(sql`DROP TABLE \`seasonal_issues\`;`)
  await db.run(sql`DROP TABLE \`_seasonal_issues_v_blocks_text_section\`;`)
  await db.run(sql`DROP TABLE \`_seasonal_issues_v_blocks_image\`;`)
  await db.run(sql`DROP TABLE \`_seasonal_issues_v_blocks_quote\`;`)
  await db.run(sql`DROP TABLE \`_seasonal_issues_v_blocks_call_to_action\`;`)
  await db.run(sql`DROP TABLE \`_seasonal_issues_v_blocks_divider\`;`)
  await db.run(sql`DROP TABLE \`_seasonal_issues_v\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`media_id\` integer,
  	\`organizers_id\` integer,
  	\`pages_id\` integer,
  	\`stages_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`organizers_id\`) REFERENCES \`organizers\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`pages_id\`) REFERENCES \`pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`stages_id\`) REFERENCES \`stages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "media_id", "organizers_id", "pages_id", "stages_id") SELECT "id", "order", "parent_id", "path", "users_id", "media_id", "organizers_id", "pages_id", "stages_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_organizers_id_idx\` ON \`payload_locked_documents_rels\` (\`organizers_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_stages_id_idx\` ON \`payload_locked_documents_rels\` (\`stages_id\`);`)
}
