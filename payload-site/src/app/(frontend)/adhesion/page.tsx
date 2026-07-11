import React from 'react'

import { PAYASSO_URL } from '@/lib/site'

export const metadata = {
  description: "Soutenez l'association Charousse Terre d'Avenir et la vie du lieu.",
  title: 'Adhésion | Charousse',
}

export default function AdhesionPage() {
  return (
    <>
      <header className="wrap entete-page">
        <span className="label entete-page__label">Association Charousse Terre d’Avenir</span>
        <h1 className="entete-page__titre">Adhérer à Charousse</h1>
      </header>

      <article className="wrap adhesion">
        <section className="adhesion__intro rv">
          <p className="article__lead">
            Depuis 2025, l’association Charousse Terre d’Avenir veille à la continuité de ce lieu
            d’accueil, de pratique et de partage au cœur de la vallée de la Sye.
          </p>
          <p>
            En adhérant, vous contribuez à faire vivre la maison, les activités qui s’y déroulent et
            les liens qui s’y tissent. Charousse devient aussi, un peu, votre maison.
          </p>
        </section>

        <section className="adhesion__missions rv">
          <h2>Ce que votre adhésion rend possible</h2>
          <ul>
            <li>Accueillir des séjours, des stages, des événements et des séminaires ;</li>
            <li>Entretenir les chambres, la table d’hôtes et les espaces partagés ;</li>
            <li>
              Soutenir les activités agricoles, artisanales et culturelles dans le respect du vivant
              ;
            </li>
            <li>Créer du lien avec la nature à travers des actions éducatives et naturalistes ;</li>
            <li>
              Encourager les transmissions, les initiatives solidaires et les collaborations
              locales.
            </li>
          </ul>
        </section>

        <section className="adhesion__formules rv">
          <div className="adhesion__section-head">
            <h2>Choisir votre formule</h2>
            <p>Chaque adhésion est valable un an.</p>
          </div>

          <div className="adhesion__cards">
            <section className="adhesion__card" aria-labelledby="adhesion-simple">
              <p className="label">Le geste de soutien</p>
              <h3 id="adhesion-simple">Adhésion simple</h3>
              <p className="adhesion__prix">
                10&nbsp;€ <span>/ an</span>
              </p>
              <p>
                Un geste de soutien pour celles et ceux qui aiment le projet et souhaitent
                simplement accompagner Charousse dans la durée.
              </p>
            </section>

            <section
              className="adhesion__card adhesion__card--soutien"
              aria-labelledby="adhesion-soutien"
            >
              <p className="label">Pour faire vivre le lieu</p>
              <h3 id="adhesion-soutien">Adhésion de soutien</h3>
              <p className="adhesion__prix">
                60&nbsp;€ <span>/ an</span>
              </p>
              <p>
                Une manière de contribuer plus largement à l’entretien du lieu et à la vie de
                l’association.
              </p>
              <p className="adhesion__avantage">
                En remerciement, l’association vous offre chaque année une journée et une nuitée en
                formule Yogi, à réserver hors week-ends et périodes d’activité, selon les
                disponibilités de la maison.
              </p>
            </section>
          </div>

          <p className="adhesion__note">
            L’adhésion n’est pas nécessaire pour séjourner à Charousse.
          </p>
        </section>

        <section className="adhesion__paiement rv">
          <div>
            <h2>Régler votre adhésion</h2>
            <p>
              Choisissez votre formule et réglez votre adhésion en ligne, par carte bancaire, via
              Payasso.
            </p>
          </div>
          <a className="bouton" href={PAYASSO_URL} rel="noopener noreferrer" target="_blank">
            Adhérer via Payasso
          </a>
        </section>
      </article>
    </>
  )
}
