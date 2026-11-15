import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import { PageBlocks } from '@/components/PageBlocks'
import { getPageBySlug } from '@/lib/pages'
import { pageMeta, pageSeo } from '@/lib/seo'
import { getSiteSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (!page && slug !== 'contact') return {}

  return pageMeta({ ...pageSeo(slug, page?.title || 'Contact', page?.blocks), path: `/${slug}` })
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

  // Page de contact de repli, tant qu elle n existe pas dans Payload.
  if (slug !== 'contact') notFound()

  const { email } = await getSiteSettings()
  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Contact</h1>
      </header>
      <article className="wrap article">
        <p className="article__lead">
          Pour venir, séjourner ou proposer un stage, écrivez-nous.
        </p>
        <div className="prose">
          <p>
            <a href={`mailto:${email}`}>{email}</a>
          </p>
          <p>
            Gîte Charousse
            <br />
            106 chemin du Savelat
            <br />
            26400 Gigors-et-Lozeron
          </p>
          <p>
            <Link href="/plan">Voir le plan d’accès</Link>
          </p>
        </div>
      </article>
    </>
  )
}
