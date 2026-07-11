import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { SeasonalArchive } from '@/components/seasonal/SeasonalArchive'
import { SeasonalIssuePage } from '@/components/seasonal/SeasonalIssuePage'
import { getPublicSiteURL, toAbsoluteEmailURL } from '@/lib/email-url'
import { getLatestPublishedSeasonalIssue, listPublishedSeasonalIssues } from '@/lib/seasonal-issues'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const fallback: Metadata = {
    description: 'Les nouvelles de Charousse au fil des saisons.',
    title: 'Au fil des saisons',
  }

  try {
    const canonical = toAbsoluteEmailURL('/rubrique', getPublicSiteURL())
    return {
      ...fallback,
      alternates: { canonical },
      openGraph: { description: fallback.description, title: fallback.title, type: 'website', url: canonical },
    }
  } catch {
    return fallback
  }
}

export default async function SeasonalIssueIndexPage() {
  const [latest, issues] = await Promise.all([
    getLatestPublishedSeasonalIssue(),
    listPublishedSeasonalIssues(),
  ])

  if (!latest) {
    return (
      <article className="wrap article seasonal-issue__empty">
        <span className="label">Au fil des saisons</span>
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
