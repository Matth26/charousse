import { notFound } from 'next/navigation'
import React from 'react'

import { PageBlocks } from '@/components/PageBlocks'
import { getPageBySlug } from '@/lib/pages'

export const dynamic = 'force-dynamic'

// Pages sans equivalent DatoCMS (paiement / legal) : contenu de repli en clair.
const fallbackPages: Record<
  string,
  {
    kicker: string
    paragraphs: string[]
    title: string
  }
> = {
  adhesion: {
    kicker: "Association Charousse Terre d'Avenir",
    paragraphs: [
      "L'adhésion soutient le lieu, ses pratiques et l'accueil des personnes qui viennent se poser dans la vallée.",
      'Le paiement en ligne sera repris dans cette version après la mise en place du modèle Stripe et des emails transactionnels.',
    ],
    title: 'Adhésion',
  },
  contact: {
    kicker: 'Venir, écrire, organiser un séjour',
    paragraphs: [
      'Pour toute demande de séjour, de retraite ou de stage, contactez directement Charousse par email.',
      'Le futur formulaire Payload permettra de centraliser les demandes et les confirmations côté admin.',
    ],
    title: 'Contact',
  },
  'mentions-legales': {
    kicker: "Association Charousse Terre d'Avenir",
    paragraphs: [
      "Association régie par la loi du 1er juillet 1901. Les informations légales complètes seront reprises depuis le site Gatsby lors de la migration de contenu.",
      'Le contenu est désormais prévu pour être administré dans Payload CMS.',
    ],
    title: 'Mentions légales',
  },
}

// Sous-titre editorial par slug pour les pages issues de DatoCMS.
const KICKERS: Record<string, string> = {
  presentation: 'Lieu de stages et de retraites',
  tarifs: 'Séjours et stages',
  vallee: 'Sye, Gervanne, Vercors',
  plan: 'Accès à Charousse',
  liens: 'Réseau local et pratiques',
  rubrique: 'Au fil des saisons',
  'politique-de-la-maison': 'Vivre le lieu',
}

type Props = {
  params: Promise<{
    slug: string
  }>
}

export default async function StaticPage({ params }: Props) {
  const { slug } = await params

  const page = await getPageBySlug(slug)
  if (page) {
    return (
      <>
        <header className="wrap entete-page">
          {KICKERS[slug] ? <span className="label entete-page__label">{KICKERS[slug]}</span> : null}
          <h1 className="entete-page__titre">{page.title}</h1>
        </header>
        <PageBlocks blocks={page.blocks} />
      </>
    )
  }

  const fallback = fallbackPages[slug]
  if (!fallback) notFound()

  const [lead, ...rest] = fallback.paragraphs
  return (
    <>
      <header className="wrap entete-page">
        <span className="label entete-page__label">{fallback.kicker}</span>
        <h1 className="entete-page__titre">{fallback.title}</h1>
      </header>
      <article className="wrap article">
        {lead ? <p className="article__lead">{lead}</p> : null}
        {rest.length > 0 ? (
          <div className="prose">
            {rest.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ) : null}
      </article>
    </>
  )
}
