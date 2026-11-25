import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { SeasonalIssuePage } from '@/components/seasonal/SeasonalIssuePage'
import { jsonLd, seasonalIssueJsonLd, seasonalIssueMeta } from '@/lib/seo'
import { getPublishedSeasonalIssueBySlug } from '@/lib/seasonal-issues'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const issue = await getPublishedSeasonalIssueBySlug(slug)
  return issue ? seasonalIssueMeta(issue) : {}
}

export default async function SeasonalIssueDetailPage({ params }: Props) {
  const { slug } = await params
  const issue = await getPublishedSeasonalIssueBySlug(slug)
  if (!issue) notFound()

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: jsonLd(seasonalIssueJsonLd(issue)) }}
        type="application/ld+json"
      />
      <SeasonalIssuePage issue={issue} />
    </>
  )
}
