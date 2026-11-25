import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import { parisMonthStartISO, parisTodayISO } from '@/lib/dates'
import type { IcsStage } from '@/lib/ics'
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

// Ce que la grille du calendrier affiche : ni description, ni coordonnees de l organisateur
// (ces props partent dans le composant client).
export type CalendarStage = {
  id: number | string
  slug: string
  title: string
  status?: Stage['status']
  kind?: Stage['kind']
  startDate?: string | null
  endDate?: string | null
  startTime?: string | null
  endTime?: string | null
  organizerName?: string | null
  summary?: string | null
}

const organizerOf = (stage: Stage) => (typeof stage.organizer === 'object' ? stage.organizer : null)

function toStageSummary(stage: Stage): StageSummary {
  return {
    kind: stage.kind,
    description: stage.description,
    endDate: stage.endDate,
    endTime: stage.endTime,
    id: stage.id,
    organizer: organizerOf(stage),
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

// Stages publies dont la date de fin (ou de debut) est >= a une borne ISO.
const publicSince = (sinceISO: string): Where[] => [
  { status: { in: ['published', 'full'] } },
  {
    or: [
      { endDate: { greater_than_equal: sinceISO } },
      { and: [{ endDate: { exists: false } }, { startDate: { greater_than_equal: sinceISO } }] },
    ],
  },
]

// Prochains stages a partir d aujourd hui (heure de Paris), sans les creneaux
// « disponible » / « ferme » du calendrier : accueil, sitemap, llms.txt.
export const getPublicStages = cache(async (limit = 12): Promise<StageSummary[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'stages' as never,
    depth: 1,
    limit,
    sort: 'startDate',
    where: {
      and: [
        ...publicSince(parisTodayISO()),
        { or: [{ kind: { equals: 'stage' } }, { kind: { exists: false } }] },
      ],
    },
  })

  return (result.docs as Stage[]).map(toStageSummary)
})

// Vue calendrier : depuis le debut du mois en cours, pour que la grille du mois
// affiche aussi les stages deja passes de ce mois, creneaux compris.
export const getCalendarStages = cache(async (limit = 200): Promise<CalendarStage[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'stages' as never,
    depth: 1,
    limit,
    populate: { organizers: { name: true } } as never,
    select: {
      endDate: true,
      endTime: true,
      kind: true,
      organizer: true,
      slug: true,
      startDate: true,
      startTime: true,
      status: true,
      summary: true,
      title: true,
    } as never,
    sort: 'startDate',
    where: { and: publicSince(parisMonthStartISO()) },
  })

  return (result.docs as Stage[]).map((stage) => ({
    endDate: stage.endDate,
    endTime: stage.endTime,
    id: stage.id,
    kind: stage.kind,
    organizerName: organizerOf(stage)?.name || null,
    slug: stage.slug,
    startDate: stage.startDate,
    startTime: stage.startTime,
    status: stage.status,
    summary: stage.summary,
    title: stage.title,
  }))
})

export function stageToIcsStage(stage: StageSummary): IcsStage {
  return {
    endDate: stage.endDate,
    endTime: stage.endTime,
    id: stage.id,
    kind: stage.kind,
    organizerName: stage.organizer?.name || null,
    slug: stage.slug,
    startDate: stage.startDate,
    startTime: stage.startTime,
    status: stage.status,
    summary: stage.summary,
    title: stage.title,
    updatedAt: stage.updatedAt,
  }
}

// Flux iCalendar : stages publies/complets depuis le debut du mois en cours,
// sans les creneaux libres ni les fermetures de la maison.
export const getIcsStages = cache(async (limit = 200): Promise<IcsStage[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'stages' as never,
    depth: 1,
    limit,
    populate: { organizers: { name: true } } as never,
    select: {
      endDate: true,
      endTime: true,
      kind: true,
      organizer: true,
      slug: true,
      startDate: true,
      startTime: true,
      status: true,
      summary: true,
      title: true,
      updatedAt: true,
    } as never,
    sort: 'startDate',
    where: {
      and: [
        ...publicSince(parisMonthStartISO()),
        { or: [{ kind: { equals: 'stage' } }, { kind: { exists: false } }] },
      ],
    },
  })

  return (result.docs as Stage[]).map((stage) => ({
    endDate: stage.endDate,
    endTime: stage.endTime,
    id: stage.id,
    kind: stage.kind,
    organizerName: organizerOf(stage)?.name || null,
    slug: stage.slug,
    startDate: stage.startDate,
    startTime: stage.startTime,
    status: stage.status,
    summary: stage.summary,
    title: stage.title,
    updatedAt: stage.updatedAt,
  }))
})

export const getStageBySlug = cache(async (slug: string): Promise<StageSummary | null> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'stages' as never,
    depth: 1,
    limit: 1,
    where: {
      and: [{ slug: { equals: slug } }, { status: { in: ['published', 'full'] } }],
    },
  })

  const stage = result.docs[0] as Stage | undefined
  return stage ? toStageSummary(stage) : null
})
