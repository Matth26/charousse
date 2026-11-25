import Link from 'next/link'
import React from 'react'

export default function NotFound() {
  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Page introuvable</h1>
      </header>
      <article className="wrap article">
        <p className="article__lead">
          Cette page n’existe pas ou a changé d’adresse.
        </p>
        <p className="erreur__liens">
          <Link className="lien" href="/">
            Retour à l’accueil
          </Link>
          <Link className="lien" href="/calendrier">
            Voir le calendrier des stages
          </Link>
        </p>
      </article>
    </>
  )
}
