import Link from 'next/link'
import React from 'react'

import { compactRange, parseStageDate } from '@/lib/dates'
import { responsiveImage } from '@/lib/image'
import { getMediaByFilename } from '@/lib/media'
import { PHOTOS, PHOTO_FILES } from '@/lib/site'
import { getSiteSettings } from '@/lib/settings'
import { stageTag } from '@/lib/stage-tag'
import { getPublicStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [stages, settings, maison, jardin, vallee] = await Promise.all([
    getPublicStages(4),
    getSiteSettings(),
    getMediaByFilename(PHOTO_FILES.maison),
    getMediaByFilename(PHOTO_FILES.jardin),
    getMediaByFilename(PHOTO_FILES.vallee),
  ])

  const hero = responsiveImage(settings.heroImage, PHOTOS.hero)!
  const maisonImg = responsiveImage(maison, PHOTOS.maison)!
  const jardinImg = responsiveImage(jardin, PHOTOS.jardin)!
  const valleeImg = responsiveImage(vallee, PHOTOS.vallee)!
  const heroAlt =
    settings.heroImage?.alt ||
    'La vallée de Sye et Gervanne au soleil couchant, vue depuis les hauteurs de Charousse'

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1 className="hero__nom">Charousse</h1>
          <div className="hero__ligne">
            <span className="label">Lieu de stages et de retraites</span>
            <span className="label">Vallée de Sye et Gervanne · Vercors</span>
          </div>
        </div>
        <figure className="bleed">
          <div className="ph">
            <img alt={heroAlt} fetchPriority="high" sizes="100vw" src={hero.src} srcSet={hero.srcSet} />
          </div>
          <div className="wrap">
            <figcaption className="hero__legende">La vallée, depuis les hauteurs de Charousse</figcaption>
          </div>
        </figure>
      </section>

      <section className="wrap phrase rv">
        <p>
          Lieu privilégié au coeur de la Nature pour les pratiques de yoga, Qi gong, chant, danse,
          théâtre, méditation, jeûne, randonnées...
        </p>
        <Link className="bouton" href="/calendrier">
          Voir le calendrier des stages
        </Link>
      </section>

      <section className="stages">
        <div className="wrap">
          <div className="stages__tete rv">
            <h2 className="stages__titre">Prochains stages</h2>
            <Link className="lien" href="/calendrier">
              Tout le calendrier
            </Link>
          </div>

          {stages.length === 0 ? (
            <p className="empty rv">
              Le calendrier des prochains stages sera publié bientôt. Écrivez-nous pour organiser un
              séjour.
            </p>
          ) : (
            stages.map((stage) => {
              const start = parseStageDate(stage.startDate)
              const end = parseStageDate(stage.endDate) || start
              const tag = stageTag(`${stage.title} ${stage.summary || ''}`)
              const meta = stage.organizer?.name
                ? `${tag.label.toLowerCase()} · ${stage.organizer.name}`
                : tag.label.toLowerCase()

              return (
                <Link className="stage rv" href={`/stages/${stage.slug}`} key={stage.id}>
                  <span className="stage__dates">{compactRange(start, end)}</span>
                  <div className="stage__body">
                    <h3 className="stage__titre">{stage.title}</h3>
                  </div>
                  <span className="stage__meta">
                    {meta}
                    {stage.status === 'full' ? <span className="stage__complet">complet</span> : null}
                  </span>
                  <span aria-hidden="true" className="stage__fleche">
                    →
                  </span>
                </Link>
              )
            })
          )}
        </div>
      </section>

      <section className="wrap lieu">
        <div className="lieu__grille">
          <div className="lieu__texte rv">
            <h2>Le lieu</h2>
            <p>
              Lovée dans son écrin de falaise, Charousse poursuit son chemin d’accueil dans la vallée
              de Sye et Gervanne.
            </p>
            <p>
              Maison ouverte aux séjours individuels et aux stages tout au long de l’année, dans un
              esprit de silence, d’étude, de repos et de pratiques partagées.
            </p>
            <Link className="lien" href="/presentation">
              Lire la présentation
            </Link>
          </div>
          <figure className="lieu__photo-a rv">
            <div className="ph">
              <img
                alt="La maison de Charousse en pierre, entourée de verdure"
                loading="lazy"
                sizes="(max-width: 900px) 100vw, 58vw"
                src={maisonImg.src}
                srcSet={maisonImg.srcSet}
              />
            </div>
            <figcaption>La maison</figcaption>
          </figure>
          <figure className="lieu__photo-b rv">
            <div className="ph">
              <img
                alt="Une personne lit dans l’herbe haute du jardin"
                loading="lazy"
                sizes="(max-width: 900px) 100vw, 58vw"
                src={jardinImg.src}
                srcSet={jardinImg.srcSet}
              />
            </div>
            <figcaption>Au jardin</figcaption>
          </figure>
          <p className="lieu__legende-b legende rv">
            Salles de travail, jardins, chemins de marche : la maison vit au rythme des saisons et
            des groupes qu’elle accueille.
          </p>
        </div>
      </section>

      <section className="wrap citation rv">
        <p>
          «&nbsp;Nos salles de travail, nos jardins et nos coeurs vous accueilleront dans l’éveil de
          notre vallon.&nbsp;»
        </p>
      </section>

      <section className="vallee">
        <figure className="bleed">
          <div className="ph">
            <img
              alt="La mer de nuages recouvre la vallée au lever du soleil"
              loading="lazy"
              sizes="100vw"
              src={valleeImg.src}
              srcSet={valleeImg.srcSet}
            />
          </div>
          <div className="wrap vallee__pied">
            <p className="legende">La vallée sous la mer de nuages</p>
            <Link className="lien" href="/vallee">
              Découvrir la vallée
            </Link>
          </div>
        </figure>
      </section>

      <section className="wrap ecrire rv">
        <p className="ecrire__phrase">Pour venir, séjourner ou proposer un stage, écrivez-nous.</p>
        <p>
          <a className="ecrire__mail" href={`mailto:${settings.email}`}>
            {settings.email}
          </a>
        </p>
        <p className="ecrire__plan">
          <Link className="lien" href="/plan">
            Voir le plan d’accès
          </Link>
        </p>
      </section>
    </>
  )
}
