import configPromise from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'

import { absoluteURL } from '@/lib/seo'
import { listPublishedSeasonalIssues } from '@/lib/seasonal-issues'
import { getPublicStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config: configPromise })
  const [pages, stages, issues] = await Promise.all([
    payload.find({ collection: 'pages', depth: 0, limit: 200, select: { slug: true, updatedAt: true } }),
    // Stages a venir seulement : les stages passes restent consultables sans etre mis en avant.
    getPublicStages(300),
    listPublishedSeasonalIssues(300),
  ])

  // Les routes fixes passent en dernier : elles l emportent sur une page Payload de meme adresse.
  const entries = new Map<string, MetadataRoute.Sitemap[number]>()
  const add = (path: string, lastModified?: string) =>
    entries.set(path, { lastModified, url: absoluteURL(path) })

  for (const page of pages.docs) add(`/${page.slug}`, page.updatedAt)
  for (const stage of stages) add(`/stages/${stage.slug}`, stage.updatedAt)
  for (const issue of issues) add(`/rubrique/${issue.slug}`, issue.updatedAt)
  for (const path of ['/', '/calendrier', '/rubrique', '/adhesion', '/contact', '/mentions-legales']) add(path)

  return [...entries.values()]
}
