'use client'

import Link from 'next/link'
import React, { useActionState, useEffect, useRef, useState } from 'react'

import { submitMembership } from '@/app/(frontend)/adhesion/actions'
import { MIN_CARD_AMOUNT, SUGGESTED_AMOUNT } from '@/lib/membership-request'
import { ASSOCIATION, PAYASSO_URL } from '@/lib/site'

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  error?: string
  label: string
  name: string
}

export function Field({ error, label, name, required, ...input }: FieldProps) {
  return (
    <label className="champ">
      <span>{label}</span>
      <input
        aria-describedby={error ? `${name}-erreur` : undefined}
        aria-invalid={Boolean(error)}
        name={name}
        required={required}
        {...input}
      />
      {error && (
        <small className="champ__erreur" id={`${name}-erreur`}>
          {error}
        </small>
      )}
    </label>
  )
}

export function AdhesionForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(submitMembership, null)
  const [paymentMethod, setPaymentMethod] = useState('card')
  const doneRef = useRef<HTMLDivElement>(null)

  // Le formulaire disparait : le focus suit le message au lieu de retomber sur <body>.
  useEffect(() => {
    if (state?.ok) doneRef.current?.focus()
  }, [state])

  if (state?.ok) {
    return (
      <div className="adhesion-form__merci" ref={doneRef} role="status" tabIndex={-1}>
        <h3>Merci, votre demande d’adhésion est enregistrée.</h3>
        {state.paymentMethod === 'card' ? (
          <>
            <p>Il reste à régler votre cotisation en ligne, par carte bancaire.</p>
            <a className="bouton" href={PAYASSO_URL} rel="noopener noreferrer" target="_blank">
              Régler via Payasso
            </a>
          </>
        ) : (
          <>
            {state.paymentMethod === 'cheque' && (
              <p>
                Établissez votre chèque à l’ordre de {ASSOCIATION.name} et envoyez-le ou déposez-le
                à l’adresse suivante : {ASSOCIATION.address}.
              </p>
            )}
            {state.paymentMethod === 'transfer' && (
              <>
                <p>Effectuez votre virement sur le compte de l’association :</p>
                <dl className="adhesion-form__rib">
                  <dt>Titulaire</dt>
                  <dd>{ASSOCIATION.name}</dd>
                  <dt>IBAN</dt>
                  <dd>{ASSOCIATION.iban}</dd>
                  <dt>BIC</dt>
                  <dd>{ASSOCIATION.bic}</dd>
                </dl>
                <p>Indiquez « Adhésion » suivi de votre nom dans le libellé du virement.</p>
              </>
            )}
            {state.paymentMethod === 'cash' && (
              <p>Vous pouvez régler votre cotisation en espèces sur place, à Charousse.</p>
            )}
            <p>
              Votre adhésion sera validée à réception de votre règlement. Pour toute question,
              écrivez-nous à <a href={`mailto:${email}`}>{email}</a>.
            </p>
          </>
        )}
      </div>
    )
  }

  const errors = state && state.ok === false ? state.errors : {}
  // React vide le formulaire apres l action : on repart de la saisie renvoyee.
  const values = state && state.ok === false ? state.values : {}
  const field = (name: string) => ({ defaultValue: values[name], error: errors[name], name })
  const checked = (name: string) => ({
    'aria-describedby': errors[name] ? `${name}-erreur` : undefined,
    'aria-invalid': Boolean(errors[name]),
    defaultChecked: values[name] === 'on',
    name,
  })

  return (
    <form action={action} className="adhesion-form">
      <div className="adhesion-form__grille">
        <Field autoComplete="given-name" {...field('firstName')} label="Prénom" required />
        <Field autoComplete="family-name" {...field('lastName')} label="Nom" required />
        <div className="adhesion-form__large">
          <Field autoComplete="street-address" {...field('address')} label="Adresse" required />
        </div>
        <Field autoComplete="postal-code" {...field('postalCode')} label="Code postal" required />
        <Field autoComplete="address-level2" {...field('city')} label="Ville" required />
        <div className="adhesion-form__large">
          <Field autoComplete="email" {...field('email')} label="Email" required type="email" />
        </div>
        <Field
          {...field('amount')}
          defaultValue={values.amount ?? SUGGESTED_AMOUNT}
          inputMode="decimal"
          label="Montant de la cotisation (€)"
          min={paymentMethod === 'card' ? MIN_CARD_AMOUNT : 1}
          required
          step="0.01"
          type="number"
        />
        <label className="champ">
          <span>Mode de règlement</span>
          <select
            aria-describedby={errors.paymentMethod ? 'paymentMethod-erreur' : undefined}
            aria-invalid={Boolean(errors.paymentMethod)}
            defaultValue={values.paymentMethod ?? 'card'}
            name="paymentMethod"
            onChange={(event) => setPaymentMethod(event.target.value)}
            required
          >
            <option value="card">Carte bancaire (minimum {MIN_CARD_AMOUNT} €)</option>
            <option value="cheque">Chèque</option>
            <option value="cash">Espèces</option>
            <option value="transfer">Virement</option>
          </select>
          {errors.paymentMethod && (
            <small className="champ__erreur" id="paymentMethod-erreur">
              {errors.paymentMethod}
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

      <label className="case">
        <input {...checked('statutes')} required type="checkbox" />
        <span>
          Je déclare souhaiter devenir membre de l’association Charousse Terre d’Avenir. Je
          reconnais avoir pris connaissance des statuts de l’association et m’engage à verser ma
          cotisation due pour l’année en cours.
        </span>
      </label>
      {errors.statutes && (
        <small className="champ__erreur" id="statutes-erreur">
          {errors.statutes}
        </small>
      )}

      <label className="case">
        <input {...checked('privacy')} required type="checkbox" />
        <span>
          J’ai pris connaissance de l’
          <Link href="/mentions-legales">
            information relative à la protection de mes données personnelles
          </Link>{' '}
          et j’accepte que les informations recueillies sur ce formulaire soient enregistrées par
          l’association Charousse Terre d’Avenir uniquement dans le cadre de la gestion des
          adhésions et de la vie de l’association. Ces données ne sont ni vendues ni utilisées à des
          fins commerciales. Je peux exercer mes droits d’accès, de rectification, d’effacement et
          d’opposition en contactant l’association.
        </span>
      </label>
      {errors.privacy && (
        <small className="champ__erreur" id="privacy-erreur">
          {errors.privacy}
        </small>
      )}

      <label className="case">
        <input {...checked('newsletter')} type="checkbox" />
        <span>Je souhaite recevoir la newsletter (max 6/an).</span>
      </label>

      {errors.form && (
        <p className="champ__erreur" role="alert">
          {errors.form}
        </p>
      )}

      <button className="bouton" disabled={pending} type="submit">
        {pending ? 'Envoi en cours' : 'Envoyer ma demande d’adhésion'}
      </button>
    </form>
  )
}
