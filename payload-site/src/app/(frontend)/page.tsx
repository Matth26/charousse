import Link from 'next/link'
import React from 'react'

import { compactRangeTokens, parseStageDate } from '@/lib/dates'
import { responsiveImage } from '@/lib/image'
import { getMediaByFilename } from '@/lib/media'
import { PHOTOS, PHOTO_FILES } from '@/lib/site'
import { getSiteSettings } from '@/lib/settings'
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

  // Test temporaire : photo de la maison en couverture a la place de la vallee.
  const hero = responsiveImage(maison, PHOTOS.maison)!
  const maisonImg = responsiveImage(maison, PHOTOS.maison)!
  const jardinImg = responsiveImage(jardin, PHOTOS.jardin)!
  const valleeImg = responsiveImage(vallee, PHOTOS.vallee)!
  const heroAlt = maison?.alt || 'La maison de Charousse'

  return (
    <>
      <section className="couverture">
        <div className="couverture__media">
          <img alt={heroAlt} fetchPriority="high" sizes="100vw" src={hero.src} srcSet={hero.srcSet} />
        </div>
        <div aria-hidden="true" className="couverture__voile" />
        <div className="wrap couverture__contenu">
          <h1 className="couverture__nom">Charousse</h1>
          <div className="couverture__ligne">
            <span className="label couverture__label">Lieu de stages et de retraites</span>
            <span className="label couverture__label">Vallée de la Sye · Vercors</span>
          </div>
        </div>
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
              const meta = stage.organizer?.name || ''

              return (
                <Link className="stage rv" href={`/stages/${stage.slug}`} key={stage.id}>
                  <span className="stage__dates">
                    {compactRangeTokens(start, end).map((token, index) =>
                      token.weekday ? (
                        <span className="stage__jour" key={index}>
                          {token.text}
                        </span>
                      ) : (
                        <React.Fragment key={index}>{token.text}</React.Fragment>
                      ),
                    )}
                  </span>
                  <div className="stage__body">
                    <h3 className="stage__titre">{stage.title}</h3>
                  </div>
                  <span className="stage__meta">
                    {meta ? meta : null}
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
              de la Sye.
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
          </figure>
          <figure className="lieu__photo-b rv">
            <div className="ph">
              <img
                alt="La terrasse en bois du jardin, sous un arbre, avec vue sur la vallée"
                loading="lazy"
                sizes="(max-width: 900px) 100vw, 58vw"
                src={jardinImg.src}
                srcSet={jardinImg.srcSet}
              />
            </div>
          </figure>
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
