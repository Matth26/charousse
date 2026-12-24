import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { Page } from '@/payload-types'

export const getPageBySlug = cache(async (slug: string): Promise<Page | null> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'pages' as never,
    depth: 2,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  return (result.docs[0] as Page) || null
})
