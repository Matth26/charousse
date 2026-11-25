import configPromise from '@payload-config'
import { getPayload, NotFound } from 'payload'
import { cache } from 'react'

import type { SeasonalIssue, User } from '@/payload-types'

const publishedOnly = { _status: { equals: 'published' } } as const

export function isSeasonalIssueNotFound(error: unknown) {
  return error instanceof NotFound
}

export const getLatestPublishedSeasonalIssue = cache(async (): Promise<SeasonalIssue | null> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'seasonal-issues',
    depth: 2,
    limit: 1,
    overrideAccess: false,
    sort: '-publicationDate,-createdAt',
    where: publishedOnly,
  })

  return result.docs[0] || null
})

export const getPublishedSeasonalIssueBySlug = cache(async (
  slug: string,
): Promise<SeasonalIssue | null> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'seasonal-issues',
    depth: 2,
    limit: 1,
    overrideAccess: false,
    where: {
      and: [publishedOnly, { slug: { equals: slug } }],
    },
  })

  return result.docs[0] || null
})

// Archives, sitemap, llms.txt : sans les blocs (JSON lourd), inutiles a ces listes.
export const listPublishedSeasonalIssues = cache(async (limit = 100): Promise<SeasonalIssue[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'seasonal-issues',
    depth: 1,
    limit,
    overrideAccess: false,
    select: {
      excerpt: true,
      heroImage: true,
      publicationDate: true,
      season: true,
      slug: true,
      title: true,
      updatedAt: true,
      year: true,
    },
    sort: '-publicationDate,-createdAt',
    where: publishedOnly,
  })

  return result.docs as SeasonalIssue[]
})

export async function getSeasonalIssueDraftByID(
  id: number,
  user: User,
): Promise<SeasonalIssue | null> {
  const payload = await getPayload({ config: configPromise })

  return payload.findByID({
    collection: 'seasonal-issues',
    depth: 2,
    draft: true,
    id,
    overrideAccess: false,
    user,
  })
}
