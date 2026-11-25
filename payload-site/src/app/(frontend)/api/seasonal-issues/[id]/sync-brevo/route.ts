import { NextResponse } from 'next/server'

import { BrevoSyncConflictError, BrevoSyncError, syncSeasonalIssueToBrevo } from '@/lib/brevo/sync'
import { getAuthenticatedPayloadUser } from '@/lib/payload-auth'
import { isSeasonalIssueNotFound } from '@/lib/seasonal-issues'

type Context = { params: Promise<{ id: string }> }

const privateHeaders = { 'cache-control': 'private, no-store, max-age=0', 'x-robots-tag': 'noindex, nofollow' }

function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, {
    ...init,
    headers: { ...privateHeaders, ...init?.headers },
  })
}

export async function POST(request: Request, { params }: Context) {
  // CSRF defense-in-depth on top of Payload's SameSite cookie.
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: 'Origine de la requête refusée.' }, { status: 403 })
  }

  const user = await getAuthenticatedPayloadUser(request.headers)
  if (!user) return json({ error: 'Authentification requise.' }, { status: 401 })

  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id <= 0) {
    return json({ error: 'Identifiant invalide.' }, { status: 400 })
  }

  try {
    const result = await syncSeasonalIssueToBrevo(id, user)
    return json(result)
  } catch (error) {
    if (isSeasonalIssueNotFound(error)) return json({ error: 'Rubrique introuvable.' }, { status: 404 })
    const status = error instanceof BrevoSyncConflictError ? 409 : 422
    const message = error instanceof BrevoSyncConflictError || error instanceof BrevoSyncError
      ? error.message
      : error instanceof Error && /^(La variable BREVO_|BREVO_API_BASE_URL)/.test(error.message)
        ? error.message
        : 'Synchronisation Brevo impossible.'
    return json({ error: message }, { status })
  }
}
