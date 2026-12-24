import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`seasonal_issues\` ADD \`brevo_sync_lock_token\` text;`)
  await db.run(sql`ALTER TABLE \`_seasonal_issues_v\` ADD \`version_brevo_sync_lock_token\` text;`)
  await db.run(sql`CREATE TABLE \`seasonal_issue_brevo_locks\` (
    \`issue_id\` integer PRIMARY KEY NOT NULL,
    \`token\` text NOT NULL,
    \`locked_at\` text NOT NULL,
    FOREIGN KEY (\`issue_id\`) REFERENCES \`seasonal_issues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );`)
  await db.run(sql`CREATE INDEX \`seasonal_issue_brevo_locks_locked_at_idx\` ON \`seasonal_issue_brevo_locks\` (\`locked_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`seasonal_issue_brevo_locks\`;`)
  await db.run(sql`ALTER TABLE \`seasonal_issues\` DROP COLUMN \`brevo_sync_lock_token\`;`)
  await db.run(sql`ALTER TABLE \`_seasonal_issues_v\` DROP COLUMN \`version_brevo_sync_lock_token\`;`)
}
