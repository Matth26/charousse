import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

import { getDefaultAccessGuide } from '../lib/default-access-guide.ts'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`pages_blocks_access_guide_routes_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`text\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`pages_blocks_access_guide_routes\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_routes_steps_order_idx\` ON \`pages_blocks_access_guide_routes_steps\` (\`_order\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_routes_steps_parent_id_idx\` ON \`pages_blocks_access_guide_routes_steps\` (\`_parent_id\`);`,
  )
  await db.run(sql`CREATE TABLE \`pages_blocks_access_guide_routes\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`pages_blocks_access_guide\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_routes_order_idx\` ON \`pages_blocks_access_guide_routes\` (\`_order\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_routes_parent_id_idx\` ON \`pages_blocks_access_guide_routes\` (\`_parent_id\`);`,
  )
  await db.run(sql`CREATE TABLE \`pages_blocks_access_guide_notes\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`body\` text NOT NULL,
  	\`link_label\` text,
  	\`link_url\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`pages_blocks_access_guide\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_notes_order_idx\` ON \`pages_blocks_access_guide_notes\` (\`_order\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_notes_parent_id_idx\` ON \`pages_blocks_access_guide_notes\` (\`_parent_id\`);`,
  )
  await db.run(sql`CREATE TABLE \`pages_blocks_access_guide\` (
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
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_order_idx\` ON \`pages_blocks_access_guide\` (\`_order\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_parent_id_idx\` ON \`pages_blocks_access_guide\` (\`_parent_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX \`pages_blocks_access_guide_path_idx\` ON \`pages_blocks_access_guide\` (\`_path\`);`,
  )

  const plan = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'plan' } },
    limit: 1,
    pagination: false,
  })
  const current = plan.docs[0]
  if (current && !current.blocks?.some((block) => block.blockType === 'accessGuide')) {
    await payload.update({
      collection: 'pages',
      id: current.id,
      data: { blocks: [getDefaultAccessGuide()] },
    })
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`pages_blocks_access_guide_routes_steps\`;`)
  await db.run(sql`DROP TABLE \`pages_blocks_access_guide_routes\`;`)
  await db.run(sql`DROP TABLE \`pages_blocks_access_guide_notes\`;`)
  await db.run(sql`DROP TABLE \`pages_blocks_access_guide\`;`)
}
