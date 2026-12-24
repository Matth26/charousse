import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

// La page tarifs Payload vivait en /tarifs-2 pour ne pas heurter l'ancienne page Dato.
export async function up({ payload }: MigrateUpArgs): Promise<void> {
  const pages = await payload.find({
    collection: 'pages',
    where: { slug: { in: ['tarifs', 'tarifs-2'] } },
    pagination: false,
  })
  const current = pages.docs.find((page) => page.slug === 'tarifs-2')
  if (!current) return

  const legacy = pages.docs.find((page) => page.slug === 'tarifs')
  if (legacy) await payload.delete({ collection: 'pages', id: legacy.id })
  await payload.update({ collection: 'pages', id: current.id, data: { slug: 'tarifs' } })
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.update({
    collection: 'pages',
    where: { slug: { equals: 'tarifs' } },
    data: { slug: 'tarifs-2' },
  })
}
