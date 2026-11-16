import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { Organizer, Stage } from '@/payload-types'

export type StageSummary = {
  kind?: Stage['kind']
  description?: Stage['description']
  summary?: string | null
  endDate?: string | null
  endTime?: string | null
  id: number | string
  organizer?: Organizer | null
  price?: number | null
  seo?: Stage['seo']
  slug: string
  startDate?: string | null
  startTime?: string | null
  status?: Stage['status']
  title: string
  updatedAt?: string
}

function toStageSummary(stage: Stage): StageSummary {
  return {
    kind: stage.kind,
    description: stage.description,
    endDate: stage.endDate,
    endTime: stage.endTime,
    id: stage.id,
    organizer: typeof stage.organizer === 'object' ? stage.organizer : null,
    price: stage.price,
    seo: stage.seo,
    slug: stage.slug,
    startDate: stage.startDate,
    startTime: stage.startTime,
    status: stage.status,
    summary: stage.summary,
    title: stage.title,
    updatedAt: stage.updatedAt,
  }
}

// Recupere les stages publies dont la date de fin (ou de debut) est >= a une
// borne ISO, tries par ordre chronologique ascendant.
async function findStagesSince(limit: number, sinceISO: string): Promise<StageSummary[]> {
  const payload = await getPayload({ config: configPromise })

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
            { endDate: { greater_than_equal: sinceISO } },
            { and: [{ endDate: { exists: false } }, { startDate: { greater_than_equal: sinceISO } }] },
          ],
        },
      ],
    },
  })

  return (result.docs as Stage[]).map(toStageSummary)
}

// Prochains stages : a partir d aujourd hui (liste, page d accueil).
export function getPublicStages(limit = 12): Promise<StageSummary[]> {
  const now = new Date()
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString()

  return findStagesSince(limit, today)
}

// Vue calendrier : depuis le debut du mois en cours, pour que la grille du mois
// affiche aussi les stages deja passes de ce mois.
export function getCalendarStages(limit = 200): Promise<StageSummary[]> {
  const now = new Date()
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()

  return findStagesSince(limit, monthStart)
}

export const getStageBySlug = cache(async (slug: string): Promise<StageSummary | null> => {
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
})
