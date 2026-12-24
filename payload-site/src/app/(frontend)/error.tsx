'use client'

import Link from 'next/link'
import React, { useEffect } from 'react'

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Un souci est survenu</h1>
      </header>
      <article className="wrap article">
        <p className="article__lead">
          La page n’a pas pu s’afficher. Réessayez dans un instant ; si le problème continue,
          revenez à l’accueil.
        </p>
        <p className="erreur__liens">
          <button className="bouton" onClick={() => retry()} type="button">
            Réessayer
          </button>
          <Link className="lien" href="/">
            Retour à l’accueil
          </Link>
        </p>
      </article>
    </>
  )
}
