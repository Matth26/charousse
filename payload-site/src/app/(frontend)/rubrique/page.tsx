import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { SeasonalArchive } from '@/components/seasonal/SeasonalArchive'
import { SeasonalIssuePage } from '@/components/seasonal/SeasonalIssuePage'
import { pageMeta, seasonalIssueMeta } from '@/lib/seo'
import { getLatestPublishedSeasonalIssue, listPublishedSeasonalIssues } from '@/lib/seasonal-issues'

export const dynamic = 'force-dynamic'

// /rubrique affiche le dernier numero : on le declare comme copie de sa page
// permanente pour que les deux URL ne se concurrencent pas.
export async function generateMetadata(): Promise<Metadata> {
  const latest = await getLatestPublishedSeasonalIssue()
  if (latest) return seasonalIssueMeta(latest)

  return pageMeta({
    description: 'Les nouvelles de Charousse au fil des saisons.',
    path: '/rubrique',
    title: 'Au fil des saisons',
  })
}

export default async function SeasonalIssueIndexPage() {
  const [latest, issues] = await Promise.all([
    getLatestPublishedSeasonalIssue(),
    listPublishedSeasonalIssues(),
  ])

  if (!latest) {
    return (
      <article className="wrap article seasonal-issue__empty">
        <h1>La prochaine rubrique arrive bientôt.</h1>
        <p>Revenez prochainement pour découvrir les nouvelles de Charousse.</p>
      </article>
    )
  }

  return (
    <>
      <SeasonalIssuePage issue={latest} />
      <p className="wrap seasonal-issue__permalink">
        <Link href={`/rubrique/${latest.slug}`}>Voir l’édition permanente</Link>
      </p>
      <SeasonalArchive issues={issues.filter((issue) => issue.id !== latest.id)} />
    </>
  )
}
