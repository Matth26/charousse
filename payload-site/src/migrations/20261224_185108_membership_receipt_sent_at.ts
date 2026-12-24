import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`memberships\` ADD \`receipt_sent_at\` text;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`memberships\` DROP COLUMN \`receipt_sent_at\`;`)
}
