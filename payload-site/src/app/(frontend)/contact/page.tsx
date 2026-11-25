import Link from 'next/link'
import React from 'react'

import { ContactForm } from '@/components/ContactForm'
import { SocialLabel } from '@/components/SocialLabel'
import { pageMeta } from '@/lib/seo'
import { getSiteSettings } from '@/lib/settings'

// Les reglages du site (courriel, reseaux) sont relus a chaque requete.
export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  description:
    'Écrire à Charousse pour un séjour individuel, un groupe ou un stage dans la vallée de la Sye (Vercors, Drôme).',
  path: '/contact',
  title: 'Nous écrire',
})

export default async function ContactPage() {
  const { email, social } = await getSiteSettings()

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Nous écrire</h1>
      </header>
      <article className="wrap contact">
        <p className="article__lead">Pour venir, séjourner ou proposer un stage, écrivez-nous.</p>
        <p className="contact__email">
          Par le formulaire ci-dessous, ou directement à <a href={`mailto:${email}`}>{email}</a>.
        </p>
        <ContactForm />
        <section className="contact__direct">
          <h2>Adresse</h2>
          <address>
            Gîte Charousse
            <br />
            106 chemin du Savelat
            <br />
            26400 Gigors-et-Lozeron
          </address>
          <Link className="lien" href="/plan">
            Voir le plan d’accès
          </Link>
        </section>
        <section className="contact__direct">
          <h2>Nous suivre</h2>
          <p>
            Sur Instagram, nous partageons la vie du lieu au fil des saisons : les stages, les
            séjours, la vallée. Pour recevoir les nouvelles de Charousse par email, inscrivez-vous
            à <a href="#infolettre">la newsletter</a> en bas de page.
          </p>
          <p className="contact__social">
            {social.map((item) => (
              <a href={item.url} key={item.url} rel="noopener noreferrer" target="_blank">
                <SocialLabel {...item} />
              </a>
            ))}
          </p>
        </section>
      </article>
    </>
  )
}
