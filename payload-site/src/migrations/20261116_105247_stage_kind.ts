import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`stages\` ADD \`kind\` text DEFAULT 'stage' NOT NULL;`)
  // Jusqu ici « sans organisateur » valait « libre », ce qui rangeait aussi la trêve
  // hivernale ou la période festive parmi les créneaux libres.
  await db.run(sql`UPDATE \`stages\` SET \`kind\` = 'available'
    WHERE \`organizer_id\` IS NULL AND lower(\`title\`) LIKE '%disponible%';`)
  await db.run(sql`UPDATE \`stages\` SET \`kind\` = 'closed' WHERE \`title\` LIKE 'Trêve%';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`stages\` DROP COLUMN \`kind\`;`)
}
