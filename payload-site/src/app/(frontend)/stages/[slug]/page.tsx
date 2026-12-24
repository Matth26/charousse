import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import { StageCalendarMenu } from '@/components/CalendarExport'
import { formatStageDateRange } from '@/lib/dates'
import { googleCalendarStageUrl } from '@/lib/ics'
import { responsiveImage } from '@/lib/image'
import { getMediaByFilename } from '@/lib/media'
import { jsonLd, lexicalToText, pageMeta, stageJsonLd, stageSeo } from '@/lib/seo'
import { PHOTOS, PHOTO_FILES } from '@/lib/site'
import { getStageBySlug, stageToIcsStage } from '@/lib/stages'
import { safeHref } from '@/lib/url'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const stage = await getStageBySlug(slug)
  if (!stage) return {}

  return pageMeta({ ...stageSeo(stage), path: `/stages/${stage.slug}`, type: 'article' })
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

  const organizer = stage.organizer
  const organizerWebsite = organizer?.website ? safeHref(organizer.website) : null
  // Creneau libre ou fermeture de la maison : pas un evenement.
  const isSlot = stage.kind === 'available' || stage.kind === 'closed'

  // Évite les répétitions entre le titre, le résumé et l'ouverture de la description.
  const summary = stage.summary?.trim() || ''
  const normalizedTitle = normalize(stage.title)
  const normalizedSummary = normalize(summary)
  const descriptionText = stage.description
    ? normalize(lexicalToText((stage.description as { root?: unknown }).root))
    : ''
  const showSummary =
    Boolean(summary) &&
    normalizedSummary !== normalizedTitle &&
    !descriptionText.startsWith(normalizedSummary)
  const showDescription = Boolean(stage.description) && descriptionText !== normalizedSummary

  // Quand l organisateur n a pas rédigé de description, la colonne principale
  // reste vide a cote des infos pratiques : on presente alors le lieu.
  const maison = showDescription ? null : await getMediaByFilename(PHOTO_FILES.maison)
  const maisonImg = maison ? responsiveImage(maison, PHOTOS.maison) : null

  return (
    <>
      {/* Creneaux libres et fermetures ne sont pas des evenements. */}
      {organizer && !isSlot ? (
        <script
          dangerouslySetInnerHTML={{ __html: jsonLd(stageJsonLd(stage)) }}
          type="application/ld+json"
        />
      ) : null}
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">{stage.title}</h1>
      </header>

      <article className="wrap detail">
        <Link className="lien lien--retour detail__retour" href="/calendrier">
          Retour au calendrier
        </Link>

        <div className="detail__grille">
          <div className="detail__main">
            {showSummary ? <p className="detail__lead">{summary}</p> : null}

            {showDescription ? (
              <div className="prose">
                <RichText data={stage.description} />
              </div>
            ) : (
              <div className="detail__accueil">
                {maisonImg ? (
                  <figure className="detail__accueil-photo">
                    <div className="ph">
                      <img
                        alt="La maison de Charousse en pierre, entourée de verdure"
                        loading="lazy"
                        sizes="(max-width: 820px) 100vw, 60vw"
                        src={maisonImg.src}
                        srcSet={maisonImg.srcSet}
                      />
                    </div>
                    <figcaption>La maison</figcaption>
                  </figure>
                ) : null}
                {stage.kind === 'closed' ? (
                  <p>La maison est fermée pendant cette période.</p>
                ) : stage.kind === 'available' ? (
                  <p>
                    Ces dates sont libres pour accueillir un stage.{' '}
                    <Link href="/contact">Écrivez-nous</Link> pour les réserver.
                  </p>
                ) : (
                  <p>
                    Charousse accueille ce stage dans son écrin de falaise, au cœur de la vallée de
                    la Sye.
                  </p>
                )}
                <p>
                  Maison ouverte aux séjours et aux stages tout au long de l’année, dans un esprit
                  de silence, d’étude, de repos et de pratiques partagées.
                </p>
                <Link className="lien" href="/presentation">
                  Découvrir le lieu
                </Link>
              </div>
            )}
          </div>

          <aside className="detail__aside">
            <div className="infos">
              <h2 className="infos__titre">Infos pratiques</h2>
              <div className="infos__body">
                <dl className="infos__liste">
                  <div>
                    <dt>Dates</dt>
                    <dd>
                      {stage.startDate ? (
                        <time dateTime={stage.startDate.slice(0, 10)}>
                          {formatStageDateRange(
                            stage.startDate,
                            stage.endDate,
                            stage.startTime,
                            stage.endTime,
                          )}
                        </time>
                      ) : (
                        formatStageDateRange(null)
                      )}
                    </dd>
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

                {organizer?.email || organizerWebsite ? (
                  <div className="infos__contact">
                    {organizer?.email ? (
                      <a className="bouton" href={`mailto:${organizer.email}`}>
                        {organizer.name ? `Écrire à ${organizer.name}` : 'Envoyer un e-mail'}
                      </a>
                    ) : null}
                    {organizerWebsite ? (
                      <a
                        className="infos__lien"
                        href={organizerWebsite}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        Voir le site
                      </a>
                    ) : null}
                  </div>
                ) : null}

                {!isSlot && stage.startDate ? (
                  <StageCalendarMenu
                    googleUrl={googleCalendarStageUrl(stageToIcsStage(stage))}
                    icsHref={`/stages/${encodeURIComponent(stage.slug)}/calendrier.ics`}
                  />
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
