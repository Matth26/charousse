import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { SeasonalIssuePage } from '@/components/seasonal/SeasonalIssuePage'
import { pageMeta } from '@/lib/seo'
import { getPublishedSeasonalIssueBySlug } from '@/lib/seasonal-issues'
import type { Media } from '@/payload-types'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
}

function isMedia(value: number | Media | null | undefined): value is Media {
  return typeof value === 'object' && value !== null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const issue = await getPublishedSeasonalIssueBySlug(slug)
  if (!issue) return {}

  const hero = isMedia(issue.heroImage)
    ? issue.heroImage.sizes?.lg || issue.heroImage.sizes?.md || issue.heroImage
    : null

  return pageMeta({
    description: issue.excerpt,
    image: hero?.url
      ? {
          alt: (isMedia(issue.heroImage) && issue.heroImage.alt) || issue.title,
          height: hero.height || undefined,
          url: hero.url,
          width: hero.width || undefined,
        }
      : undefined,
    path: `/rubrique/${issue.slug}`,
    title: issue.title,
    type: 'article',
  })
}

export default async function SeasonalIssueDetailPage({ params }: Props) {
  const { slug } = await params
  const issue = await getPublishedSeasonalIssueBySlug(slug)
  if (!issue) notFound()

  return <SeasonalIssuePage issue={issue} />
}
