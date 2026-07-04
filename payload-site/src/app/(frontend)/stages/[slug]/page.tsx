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

/** Aplatit le richtext Lexical en texte brut pour reperer les doublons de resume. */
function lexicalToText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const record = node as { text?: unknown; children?: unknown }
  if (typeof record.text === 'string') return record.text
  if (Array.isArray(record.children)) return record.children.map(lexicalToText).join(' ')
  return ''
}

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase()
}

export default async function StagePage({ params }: Props) {
  const { slug } = await params
  const stage = await getStageBySlug(slug)

  if (!stage) {
    notFound()
  }

  const tag = stageTag(`${stage.title} ${stage.summary || ''}`)
  const organizer = stage.organizer

  // Evite d afficher deux fois le meme texte quand description == resume.
  const summary = stage.summary?.trim() || ''
  const descriptionText = stage.description
    ? normalize(lexicalToText((stage.description as { root?: unknown }).root))
    : ''
  const showDescription = Boolean(stage.description) && descriptionText !== normalize(summary)

  return (
    <>
      <header className="wrap entete-page">
        <span className="label entete-page__label">
          {formatStageDateRange(stage.startDate, stage.endDate)}
        </span>
        <h1 className="entete-page__titre">{stage.title}</h1>
      </header>

      <article className="wrap detail">
        <Link className="lien lien--retour detail__retour" href="/calendrier">
          Retour au calendrier
        </Link>

        <div className="detail__grille">
          <div className="detail__main">
            {summary ? <p className="detail__lead">{summary}</p> : null}

            {showDescription ? (
              <div className="prose">
                <RichText data={stage.description} />
              </div>
            ) : null}
          </div>

          <aside className="detail__aside">
            <div className="infos">
              <h2 className="infos__titre">Infos pratiques</h2>
              <div className="infos__body">
                <dl className="infos__liste">
                  <div>
                    <dt>Dates</dt>
                    <dd>{formatStageDateRange(stage.startDate, stage.endDate)}</dd>
                  </div>
                  <div>
                    <dt>Discipline</dt>
                    <dd>{tag.label}</dd>
                  </div>
                  {stage.status === 'full' ? (
                    <div>
                      <dt>Statut</dt>
                      <dd className="infos__complet">Complet</dd>
                    </div>
                  ) : null}
                  {organizer?.name ? (
                    <div>
                      <dt>Proposé par</dt>
                      <dd>{organizer.name}</dd>
                    </div>
                  ) : null}
                  {organizer?.phone ? (
                    <div>
                      <dt>Téléphone</dt>
                      <dd>
                        <a href={`tel:${organizer.phone.replace(/\s+/g, '')}`}>{organizer.phone}</a>
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {organizer?.email || organizer?.website ? (
                  <div className="infos__contact">
                    {organizer?.email ? (
                      <a className="bouton" href={`mailto:${organizer.email}`}>
                        Écrire à l’organisateur
                      </a>
                    ) : null}
                    {organizer?.website ? (
                      <a
                        className="infos__lien"
                        href={organizer.website}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        Voir le site
                      </a>
                    ) : null}
                  </div>
                ) : null}

                <div className="infos__venir">
                  <Link className="lien" href="/plan">
                    Voir le plan d’accès
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </article>
    </>
  )
}
