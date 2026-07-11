import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import React from 'react'

import { SeasonalIssuePage } from '@/components/seasonal/SeasonalIssuePage'
import { getAuthenticatedPayloadUser } from '@/lib/payload-auth'
import { getSeasonalIssueDraftByID, isSeasonalIssueNotFound } from '@/lib/seasonal-issues'

export const dynamic = 'force-dynamic'

export const metadata = {
  robots: { follow: false, index: false },
  title: 'Prévisualisation — rubrique saisonnière',
}

type Props = { params: Promise<{ id: string }> }

export default async function SeasonalIssuePreviewPage({ params }: Props) {
  const user = await getAuthenticatedPayloadUser(await headers())
  if (!user) notFound()

  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id <= 0) notFound()

  let issue
  try {
    issue = await getSeasonalIssueDraftByID(id, user)
  } catch (error) {
    if (isSeasonalIssueNotFound(error)) notFound()
    throw error
  }
  if (!issue) notFound()

  return <SeasonalIssuePage issue={issue} />
}
