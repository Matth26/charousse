import React from 'react'

import { AdhesionForm } from '@/components/AdhesionForm'
import { pageMeta } from '@/lib/seo'
import { getSiteSettings } from '@/lib/settings'

export const metadata = pageMeta({
  description:
    'Adhérer à l’association Charousse Terre d’Avenir : adhésion à prix libre (10 € conseillés par an), en ligne ou sur papier, pour soutenir la vie du lieu.',
  path: '/adhesion',
  title: 'Adhésion à l’association',
})

export default async function AdhesionPage() {
  const { email } = await getSiteSettings()

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Adhérer à Charousse</h1>
      </header>

      <article className="wrap adhesion">
        <section className="adhesion__intro rv">
          <p className="article__lead">
            Depuis 2025, l’association Charousse Terre d’Avenir veille à la continuité de ce lieu
            d’accueil, de pratique et de partage au cœur de la vallée de la Sye.
          </p>
        </section>

        <section className="adhesion__missions rv">
          <p>
            En adhérant, vous soutenez les missions que nous nous sommes fixées (extrait des
            statuts) :
          </p>
          <ul>
            <li>
              <em>
                Mettre à disposition des chambres d’hôtes et table d’hôtes au sein du parc naturel
                régional du Vercors ;
              </em>
            </li>
            <li>
              <em>Accueillir des stages, événements et séminaires ;</em>
            </li>
            <li>
              <em>
                Créer, développer et soutenir les activités agricoles, artisanales, commerciales et
                non commerciales, en valorisant les ressources locales dans le respect du vivant et
                de son équilibre ;
              </em>
            </li>
            <li>
              <em>
                Créer du lien avec la nature à travers des actions éducatives et naturalistes ;
              </em>
            </li>
            <li>
              <em>
                Renforcer le dynamisme local en favorisant les transmissions du savoir, les
                initiatives solidaires et les collaborations.
              </em>
            </li>
          </ul>
        </section>

        <section className="adhesion__formules rv">
          <div className="adhesion__section-head">
            <h2>Une adhésion à prix libre</h2>
            <p>Valable pour l’année civile, du 1er janvier au 31 décembre.</p>
          </div>

          <div className="adhesion__cards">
            <section
              className="adhesion__card adhesion__card--soutien"
              aria-labelledby="adhesion-libre"
            >
              <p className="label">Le geste de soutien</p>
              <h3 id="adhesion-libre">Vous choisissez le montant</h3>
              <p className="adhesion__prix">
                10&nbsp;€ <span>conseillés, par an</span>
              </p>
              <p>
                Un geste de soutien pour celles et ceux qui aiment le projet et souhaitent
                accompagner Charousse dans la durée. Donner davantage, c’est contribuer plus
                largement à l’entretien du lieu et à la vie de l’association.
              </p>
            </section>

            <figure className="adhesion__carte">
              <img
                alt="Carte d’adhérent de Charousse Terre d’Avenir : aquarelle de la maison sous la falaise"
                height={776}
                loading="lazy"
                src="/dessins/carte-adhesion.webp"
                width={1200}
              />
              <figcaption>La carte d’adhérent, dessinée par Céline Molina.</figcaption>
            </figure>
          </div>

          <p className="adhesion__note">
            L’adhésion n’est pas nécessaire pour séjourner à Charousse.
          </p>
        </section>

        <section className="adhesion__demande rv">
          <div className="adhesion__section-head">
            <h2>Adhérer en ligne</h2>
            <p>Ce formulaire remplace la fiche papier.</p>
          </div>
          <AdhesionForm email={email} />
          <p className="adhesion__note">
            Vous préférez le papier ?{' '}
            <a download href="/documents/fiche-adhesion.pdf">
              Téléchargez la fiche d’adhésion
            </a>{' '}
            et remettez-la à l’association avec votre règlement.
          </p>
        </section>
      </article>
    </>
  )
}
