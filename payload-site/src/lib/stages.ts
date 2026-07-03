import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { Organizer, Stage } from '@/payload-types'

export type StageSummary = {
  description?: Stage['description']
  summary?: string | null
  enableOnlinePayment?: boolean | null
  endDate?: string | null
  id: number | string
  organizer?: Organizer | null
  price?: number | null
  slug: string
  startDate?: string | null
  status?: Stage['status']
  title: string
}

function toStageSummary(stage: Stage): StageSummary {
  return {
    description: stage.description,
    enableOnlinePayment: stage.enableOnlinePayment,
    endDate: stage.endDate,
    id: stage.id,
    organizer: typeof stage.organizer === 'object' ? stage.organizer : null,
    price: stage.price,
    slug: stage.slug,
    startDate: stage.startDate,
    status: stage.status,
    summary: stage.summary,
    title: stage.title,
  }
}

export async function getPublicStages(limit = 12): Promise<StageSummary[]> {
  const payload = await getPayload({ config: configPromise })

  // Stages a venir : ceux dont la date de fin (ou de debut) n est pas passee.
  // Tri chronologique ascendant pour afficher les prochains d abord.
  const now = new Date()
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString()

  const result = await payload.find({
    collection: 'stages' as never,
    depth: 1,
    limit,
    sort: 'startDate',
    where: {
      and: [
        { status: { in: ['published', 'full'] } },
        {
          or: [
            { endDate: { greater_than_equal: today } },
            { and: [{ endDate: { exists: false } }, { startDate: { greater_than_equal: today } }] },
          ],
        },
      ],
    },
  })

  return (result.docs as Stage[]).map(toStageSummary)
}

export async function getStageBySlug(slug: string): Promise<StageSummary | null> {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'stages' as never,
    depth: 2,
    limit: 1,
    where: {
      and: [
        {
          slug: {
            equals: slug,
          },
        },
        {
          status: {
            in: ['published', 'full'],
          },
        },
      ],
    },
  })

  const stage = result.docs[0] as Stage | undefined
  return stage ? toStageSummary(stage) : null
}
