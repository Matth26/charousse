import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`stages\` ADD \`start_time\` text DEFAULT '17:00';`)
  await db.run(sql`ALTER TABLE \`stages\` ADD \`end_time\` text DEFAULT '16:00';`)
  // Le DEFAULT remplit toutes les lignes ; 17h-16h n a de sens que sur plusieurs jours.
  await db.run(sql`UPDATE \`stages\` SET \`start_time\` = NULL, \`end_time\` = NULL
    WHERE \`end_date\` IS NULL OR substr(\`end_date\`, 1, 10) <= substr(\`start_date\`, 1, 10);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`stages\` DROP COLUMN \`start_time\`;`)
  await db.run(sql`ALTER TABLE \`stages\` DROP COLUMN \`end_time\`;`)
}
