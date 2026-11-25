import React from 'react'

import { NewsletterForm } from '@/components/NewsletterForm'
import { responsiveImage } from '@/lib/image'
import type { Media, SeasonalIssue } from '@/payload-types'

import { SeasonalBlocks } from './SeasonalBlocks'

const SEASON_LABEL: Record<SeasonalIssue['season'], string> = {
  printemps: 'Printemps',
  ete: 'Été',
  automne: 'Automne',
  hiver: 'Hiver',
}

function isMedia(value: number | Media | null | undefined): value is Media {
  return typeof value === 'object' && value !== null
}

export function seasonalIssueLabel(issue: SeasonalIssue): string {
  return `${SEASON_LABEL[issue.season]} ${issue.year}`
}

const PUBLICATION_DATE = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeZone: 'Europe/Paris',
})

function publicationLabel(value?: string | null) {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? PUBLICATION_DATE.format(date) : null
}

export function SeasonalIssuePage({ issue }: { issue: SeasonalIssue }) {
  const hero = isMedia(issue.heroImage) ? responsiveImage(issue.heroImage) : null
  const published = publicationLabel(issue.publicationDate)

  return (
    <article className="seasonal-issue">
      <header className="wrap seasonal-issue__header">
        <h1 className="entete-page__titre">{issue.title}</h1>
        {published ? (
          <p className="seasonal-issue__date">
            <time dateTime={issue.publicationDate!}>{published}</time>
          </p>
        ) : null}
        <p className="seasonal-issue__excerpt">{issue.excerpt}</p>
      </header>
      {hero ? (
        <div className="wrap seasonal-issue__hero">
          <img
            alt={isMedia(issue.heroImage) ? issue.heroImage.alt || '' : ''}
            height={hero.height}
            sizes="(max-width: 1100px) 100vw, 1100px"
            src={hero.src}
            srcSet={hero.srcSet}
            style={{ objectPosition: issue.heroImagePosition || 'center' }}
            width={hero.width}
          />
        </div>
      ) : null}
      <div className="wrap article seasonal-issue__content">
        <SeasonalBlocks blocks={issue.blocks} />
        <footer className="seasonal-issue__signature">
          <span>À bientôt,</span>
          <strong>L’équipe de Charousse</strong>
        </footer>
        <section className="seasonal-issue__infolettre">
          <h2>Recevoir la rubrique</h2>
          <p>Recevez à chaque saison les nouvelles de Charousse.</p>
          <NewsletterForm />
        </section>
      </div>
    </article>
  )
}
