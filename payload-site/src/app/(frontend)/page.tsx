import Link from 'next/link'
import React from 'react'

import { compactRangeTokens, parseStageDate } from '@/lib/dates'
import { responsiveImage } from '@/lib/image'
import { getMediaByFilename } from '@/lib/media'
import { pageMeta } from '@/lib/seo'
import { PHOTOS, PHOTO_FILES } from '@/lib/site'
import { getSiteSettings } from '@/lib/settings'
import { getPublicStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({ path: '/' })

export default async function HomePage() {
  const [stages, settings, maison, jardin, vallee] = await Promise.all([
    getPublicStages(4),
    getSiteSettings(),
    getMediaByFilename(PHOTO_FILES.maison),
    getMediaByFilename(PHOTO_FILES.jardin),
    getMediaByFilename(PHOTO_FILES.vallee),
  ])

  const maisonImg = responsiveImage(maison, PHOTOS.maison)!
  const jardinImg = responsiveImage(jardin, PHOTOS.jardin)!
  const valleeImg = responsiveImage(vallee, PHOTOS.vallee)!

  return (
    <>
      {/* La couverture est la frise de la falaise (aquarelle de Céline Molina). Le nom du lieu
          est porté par la barre de navigation, posée dans le ciel du dessin. */}
      <section className="couverture">
        <h1 className="sr-only">
          Charousse, maison d’accueil pour stages et séjours dans le Vercors
        </h1>
        <img
          alt="La falaise au-dessus de Charousse, aquarelle de Céline Molina"
          className="couverture__frise"
          fetchPriority="high"
          src="/dessins/frise-couleur.jpg"
        />
      </section>

      <section className="wrap phrase rv">
        <p>
          Lovée dans son écrin de falaise, Charousse accueille stages et séjours dans la vallée de
          la Sye, aux portes du Vercors.
        </p>
        <div className="label phrase__pratiques">
          Yoga · Qi gong · chant · danse · théâtre · méditation · jeûne · randonnées
        </div>
      </section>

      <section className="wrap lieu">
        <div className="lieu__grille">
          <div className="lieu__texte rv">
            <h2>Le lieu</h2>
            <p>
              Maison d’hôtes ouverte aux séjours individuels et aux stages tout au long de l’année,
              dans un esprit de silence, d’étude, de repos et de pratiques partagées.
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
                    {stage.status === 'full' ? (
                      <span className="stage__complet">complet</span>
                    ) : null}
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

      <section className="wrap adherer rv">
        <img
          alt="La maison de Charousse sous sa falaise, aquarelle de Céline Molina"
          className="adherer__medaillon"
          loading="lazy"
          src="/dessins/medaillon.webp"
        />
        <div>
          <p className="label">Association Charousse Terre d’Avenir</p>
          <h2>Adhérer à l’association</h2>
          <p className="adherer__texte">
            L’adhésion à l’association soutient le lieu. Elle est à prix libre.
          </p>
          <Link className="lien" href="/adhesion">
            Adhérer
          </Link>
        </div>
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
