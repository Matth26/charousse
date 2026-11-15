'use client'

import React, { useActionState, useId } from 'react'

import { subscribeNewsletter } from '@/app/(frontend)/actions'

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, null)
  const id = useId()

  if (state?.ok) {
    return (
      <p className="infolettre__merci" role="status">
        Merci. Un courriel vient de vous être envoyé pour confirmer votre inscription.
      </p>
    )
  }

  const error = state && state.ok === false ? state.error : undefined

  return (
    <form action={action} className="infolettre">
      <div className="infolettre__ligne">
        <label className="champ">
          <span className="sr-only">Votre email</span>
          <input
            aria-describedby={error ? `${id}-erreur` : undefined}
            aria-invalid={Boolean(error)}
            autoComplete="email"
            name="email"
            placeholder="Votre email"
            required
            type="email"
          />
        </label>
        <button className="bouton" disabled={pending} type="submit">
          {pending ? 'Envoi en cours' : 'S’inscrire'}
        </button>
      </div>

      {/* Champ piege pour les robots, invisible et hors tabulation. */}
      <input
        aria-hidden="true"
        autoComplete="off"
        className="adhesion-form__piege"
        name="website"
        tabIndex={-1}
        type="text"
      />

      {error && (
        <small className="champ__erreur" id={`${id}-erreur`} role="alert">
          {error}
        </small>
      )}
    </form>
  )
}
