import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(
    sql`UPDATE \`pages_blocks_access_guide\`
        SET \`warning_title\` = '', \`warning_body\` = '';`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {}
