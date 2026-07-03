import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import { formatStageDateRange } from '@/lib/dates'
import { stageTag } from '@/lib/stage-tag'
import { getStageBySlug } from '@/lib/stages'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{
    slug: string
  }>
}

export default async function StagePage({ params }: Props) {
  const { slug } = await params
  const stage = await getStageBySlug(slug)

  if (!stage) {
    notFound()
  }

  const tag = stageTag(`${stage.title} ${stage.summary || ''}`)
  const organizer = stage.organizer

  return (
    <>
      <header className="wrap entete-page">
        <span className="label entete-page__label">
          {formatStageDateRange(stage.startDate, stage.endDate)}
        </span>
        <h1 className="entete-page__titre">{stage.title}</h1>
      </header>

      <article className="wrap detail">
        <Link className="lien detail__retour" href="/calendrier">
          Retour au calendrier
        </Link>

        <p className="detail__meta">
          {tag.label}
          {stage.status === 'full' ? <span className="detail__complet"> · complet</span> : null}
        </p>

        {stage.summary ? <p className="detail__lead">{stage.summary}</p> : null}

        {stage.description ? (
          <div className="prose">
            <RichText data={stage.description} />
          </div>
        ) : null}

        {organizer?.name ? (
          <div className="detail__orga">
            <p className="detail__orga-nom">Proposé par {organizer.name}</p>
            <div className="detail__orga-infos">
              {organizer.phone ? <span>{organizer.phone}</span> : null}
              {organizer.email ? <a href={`mailto:${organizer.email}`}>{organizer.email}</a> : null}
              {organizer.website ? (
                <a href={organizer.website} rel="noopener noreferrer" target="_blank">
                  Site
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </article>
    </>
  )
}
