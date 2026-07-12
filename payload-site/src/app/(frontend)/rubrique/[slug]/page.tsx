import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { SeasonalIssuePage } from '@/components/seasonal/SeasonalIssuePage'
import { getPublicSiteURL, toAbsoluteEmailURL } from '@/lib/email-url'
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

  try {
    const siteURL = getPublicSiteURL()
    const canonical = toAbsoluteEmailURL(`/rubrique/${issue.slug}`, siteURL)
    const hero = isMedia(issue.heroImage)
      ? issue.heroImage.sizes?.lg || issue.heroImage.sizes?.md || issue.heroImage
      : null
    const image = hero?.url
      ? {
          alt: isMedia(issue.heroImage) ? issue.heroImage.alt || issue.title : issue.title,
          height: hero.height || undefined,
          url: toAbsoluteEmailURL(hero.url, siteURL),
          width: hero.width || undefined,
        }
      : null

    return {
      alternates: { canonical },
      description: issue.excerpt,
      openGraph: {
        description: issue.excerpt,
        images: image ? [image] : undefined,
        title: issue.title,
        type: 'article',
        url: canonical,
      },
      title: issue.title,
      twitter: {
        card: image ? 'summary_large_image' : 'summary',
        description: issue.excerpt,
        images: image ? [image.url] : undefined,
        title: issue.title,
      },
    }
  } catch {
    // The page still renders in local development before PUBLIC_SITE_URL is set.
    return { description: issue.excerpt, title: issue.title }
  }
}

export default async function SeasonalIssueDetailPage({ params }: Props) {
  const { slug } = await params
  const issue = await getPublishedSeasonalIssueBySlug(slug)
  if (!issue) notFound()

  return <SeasonalIssuePage issue={issue} />
}
