'use client'

import React, { useActionState, useEffect, useRef } from 'react'

import { submitContact } from '@/app/(frontend)/contact/actions'
import { Field } from '@/components/AdhesionForm'

// Reprend la mise en forme du formulaire d adhesion (classes adhesion-form*).
export function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, null)
  const doneRef = useRef<HTMLDivElement>(null)

  // Le formulaire disparait : le focus suit le message au lieu de retomber sur <body>.
  useEffect(() => {
    if (state?.ok) doneRef.current?.focus()
  }, [state])

  if (state?.ok) {
    return (
      <div className="adhesion-form__merci" ref={doneRef} role="status" tabIndex={-1}>
        <h3>Merci, votre message est bien parti.</h3>
        <p>Nous vous répondrons par email dès que possible.</p>
      </div>
    )
  }

  const errors = state && state.ok === false ? state.errors : {}
  // React vide le formulaire apres l action : on repart de la saisie renvoyee.
  const values = state && state.ok === false ? state.values : {}
  const field = (name: string) => ({ defaultValue: values[name], error: errors[name], name })

  return (
    <form action={action} className="adhesion-form">
      <div className="adhesion-form__grille">
        <Field autoComplete="name" {...field('name')} label="Nom" required />
        <Field autoComplete="email" {...field('email')} label="Email" required type="email" />
        <label className="champ adhesion-form__large">
          <span>Message</span>
          <textarea
            aria-describedby={errors.message ? 'message-erreur' : undefined}
            aria-invalid={Boolean(errors.message)}
            defaultValue={values.message}
            name="message"
            required
            rows={7}
          />
          {errors.message && (
            <small className="champ__erreur" id="message-erreur">
              {errors.message}
            </small>
          )}
        </label>
      </div>

      {/* Champ piege pour les robots, invisible et hors tabulation. */}
      <input
        aria-hidden="true"
        autoComplete="new-password"
        className="adhesion-form__piege"
        name="companyFax"
        tabIndex={-1}
        type="text"
      />

      <p className="contact__donnees">
        Vos coordonnées servent uniquement à vous répondre : le message nous parvient par email et
        n’est pas conservé sur le site.
      </p>

      {errors.form && (
        <p className="champ__erreur" role="alert">
          {errors.form}
        </p>
      )}

      <button className="bouton" disabled={pending} type="submit">
        {pending ? 'Envoi en cours' : 'Envoyer le message'}
      </button>
    </form>
  )
}
