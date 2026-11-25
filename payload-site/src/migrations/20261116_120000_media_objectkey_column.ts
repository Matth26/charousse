import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

// Le champ _objectKey du plugin R2 donne la colonne `_objectkey` (to-snake-case ne coupe
// pas le camelCase apres un « _ »), pas `_object_key` comme ajoute a la main en 3.93.
// Sans elle, SQLite renvoie la chaine « _objectkey » et les fichiers sont cherches sous
// _objectkey/<fichier> dans R2.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`media\` RENAME COLUMN \`_object_key\` TO \`_objectkey\`;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`media\` RENAME COLUMN \`_objectkey\` TO \`_object_key\`;`)
}
