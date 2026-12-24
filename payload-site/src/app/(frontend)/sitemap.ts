import configPromise from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'

import { absoluteURL } from '@/lib/seo'
import { listPublishedSeasonalIssues } from '@/lib/seasonal-issues'
import { getPublicStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

const latest = (dates: (string | null | undefined)[]) =>
  dates.filter((date): date is string => Boolean(date)).sort().at(-1)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config: configPromise })
  const [pages, stages, issues] = await Promise.all([
    payload.find({ collection: 'pages', depth: 0, limit: 200, select: { slug: true, updatedAt: true } }),
    // Stages a venir seulement (sans les creneaux « disponible » / « ferme ») :
    // les stages passes restent consultables sans etre mis en avant.
    getPublicStages(300),
    listPublishedSeasonalIssues(300),
  ])

  const stagesUpdated = latest(stages.map((stage) => stage.updatedAt))
  const fixed: [string, string | undefined][] = [
    [
      '/',
      latest([
        stagesUpdated,
        ...pages.docs.map((page) => page.updatedAt),
        ...issues.map((issue) => issue.updatedAt),
      ]),
    ],
    ['/calendrier', stagesUpdated],
    ['/adhesion', undefined],
    ['/contact', undefined],
    ['/mentions-legales', undefined],
  ]
  // /rubrique se declare copie du dernier numero, deja liste : seulement tant qu il n y en a aucun.
  if (!issues.length) fixed.push(['/rubrique', undefined])

  // Les routes fixes passent en dernier : elles l emportent sur une page Payload de meme adresse,
  // sans effacer sa date de modification.
  const entries = new Map<string, MetadataRoute.Sitemap[number]>()
  const add = (path: string, lastModified?: string) =>
    entries.set(path, {
      lastModified: lastModified || entries.get(path)?.lastModified,
      url: absoluteURL(path),
    })

  for (const page of pages.docs) add(`/${page.slug}`, page.updatedAt)
  for (const stage of stages) add(`/stages/${stage.slug}`, stage.updatedAt)
  for (const issue of issues) add(`/rubrique/${issue.slug}`, issue.updatedAt)
  for (const [path, lastModified] of fixed) add(path, lastModified)

  return [...entries.values()]
}
