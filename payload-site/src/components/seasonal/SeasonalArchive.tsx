import Link from 'next/link'
import React from 'react'

import { responsiveImage } from '@/lib/image'
import type { Media, SeasonalIssue } from '@/payload-types'

import { seasonalIssueLabel } from './SeasonalIssuePage'

function isMedia(value: number | Media | null | undefined): value is Media {
  return typeof value === 'object' && value !== null
}

export function SeasonalArchive({ issues }: { issues: SeasonalIssue[] }) {
  if (!issues.length) return null

  return (
    <section aria-labelledby="rubrique-archives" className="wrap seasonal-archive">
      <h2 id="rubrique-archives">Archives</h2>
      <div className="seasonal-archive__list">
        {issues.map((issue) => {
          const image = isMedia(issue.heroImage) ? responsiveImage(issue.heroImage) : null
          return (
            <article className="seasonal-archive__item" key={issue.id}>
              {image ? (
                <Link
                  aria-label={`Lire ${issue.title}`}
                  className="seasonal-archive__image"
                  href={`/rubrique/${issue.slug}`}
                >
                  <img
                    alt={isMedia(issue.heroImage) ? issue.heroImage.alt || '' : ''}
                    height={image.height}
                    loading="lazy"
                    sizes="(max-width: 720px) 100vw, 240px"
                    src={image.src}
                    srcSet={image.srcSet}
                    width={image.width}
                  />
                </Link>
              ) : null}
              <div>
                <span className="label">{seasonalIssueLabel(issue)}</span>
                <h3>
                  <Link href={`/rubrique/${issue.slug}`}>{issue.title}</Link>
                </h3>
                <p>{issue.excerpt}</p>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
