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
                // Doublon du lien du titre : hors tabulation et hors arbre d accessibilite.
                <Link
                  aria-hidden="true"
                  className="seasonal-archive__image"
                  href={`/rubrique/${issue.slug}`}
                  tabIndex={-1}
                >
                  <img
                    alt=""
                    height={image.height}
                    loading="lazy"
                    sizes="(max-width: 720px) 108px, 150px"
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
