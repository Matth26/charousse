import { NextResponse } from 'next/server'

import { getAuthenticatedPayloadUser } from '@/lib/payload-auth'
import { getSeasonalIssueDraftByID, isSeasonalIssueNotFound } from '@/lib/seasonal-issues'
import { getSeasonalIssueSyncStatus } from '@/lib/seasonal-sync-status'

type Context = { params: Promise<{ id: string }> }

const privateHeaders = { 'cache-control': 'private, no-store, max-age=0', 'x-robots-tag': 'noindex, nofollow' }

function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, {
    ...init,
    headers: { ...privateHeaders, ...init?.headers },
  })
}

export async function GET(request: Request, { params }: Context) {
  const user = await getAuthenticatedPayloadUser(request.headers)
  if (!user) return json({ error: 'Authentification requise.' }, { status: 401 })

  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id <= 0) {
    return json({ error: 'Identifiant invalide.' }, { status: 400 })
  }

  try {
    const issue = await getSeasonalIssueDraftByID(id, user)
    if (!issue) return json({ error: 'Rubrique introuvable.' }, { status: 404 })
    return json(await getSeasonalIssueSyncStatus(issue))
  } catch (error) {
    if (isSeasonalIssueNotFound(error)) return json({ error: 'Rubrique introuvable.' }, { status: 404 })
    const message = error instanceof Error && /^(La variable BREVO_|BREVO_API_BASE_URL)/.test(error.message)
      ? error.message
      : 'État Brevo indisponible.'
    return json({ error: message }, { status: 422 })
  }
}
