import { notFound } from 'next/navigation'
import React from 'react'

import { PageBlocks } from '@/components/PageBlocks'
import { getPageBySlug } from '@/lib/pages'

export const dynamic = 'force-dynamic'

// Pages sans equivalent DatoCMS (paiement / legal) : contenu de repli en clair.
const fallbackPages: Record<
  string,
  {
    paragraphs: string[]
    title: string
  }
> = {
  contact: {
    paragraphs: [
      'Pour toute demande de séjour, de retraite ou de stage, contactez directement Charousse par email.',
      'Le futur formulaire Payload permettra de centraliser les demandes et les confirmations côté admin.',
    ],
    title: 'Contact',
  },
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
