import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { PageBlocks } from '@/components/PageBlocks'
import { getPageBySlug } from '@/lib/pages'
import { pageMeta, pageSeo } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (!page) return {}

  return pageMeta({ ...pageSeo(slug, page.title, page.blocks), path: `/${slug}` })
}

export default async function StaticPage({ params }: Props) {
  const { slug } = await params

  const page = await getPageBySlug(slug)
  if (!page) notFound()

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">{page.title}</h1>
      </header>
      <PageBlocks annuaire={slug === 'liens'} blocks={page.blocks} />
    </>
  )
}
