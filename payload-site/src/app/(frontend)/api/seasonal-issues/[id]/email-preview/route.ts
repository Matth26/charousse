import { NextResponse } from 'next/server'

import { getAuthenticatedPayloadUser } from '@/lib/payload-auth'
import { SeasonalEmailRenderError, renderSeasonalEmail } from '@/lib/render-seasonal-email'
import { getSeasonalIssueDraftByID, isSeasonalIssueNotFound } from '@/lib/seasonal-issues'

type Context = { params: Promise<{ id: string }> }

const privateHeaders = {
  'cache-control': 'private, no-store, max-age=0',
  'x-robots-tag': 'noindex, nofollow',
}

export async function GET(request: Request, { params }: Context) {
  const user = await getAuthenticatedPayloadUser(request.headers)
  if (!user) return new NextResponse('Authentification requise.', { headers: privateHeaders, status: 401 })

  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id <= 0) {
    return new NextResponse('Identifiant invalide.', { headers: privateHeaders, status: 400 })
  }

  let issue
  try {
    issue = await getSeasonalIssueDraftByID(id, user)
  } catch (error) {
    if (isSeasonalIssueNotFound(error)) {
      return new NextResponse('Rubrique introuvable.', { headers: privateHeaders, status: 404 })
    }
    return new NextResponse('Prévisualisation indisponible.', { headers: privateHeaders, status: 500 })
  }
  if (!issue) return new NextResponse('Rubrique introuvable.', { headers: privateHeaders, status: 404 })

  try {
    const { html } = await renderSeasonalEmail(issue)
    return new NextResponse(html, {
      headers: {
        ...privateHeaders,
        'content-security-policy': "sandbox; default-src 'none'; img-src https: http: data: 'self'; style-src 'unsafe-inline'",
        'content-type': 'text/html; charset=utf-8',
      },
    })
  } catch (error) {
    const message = error instanceof SeasonalEmailRenderError ? error.message : 'Rendu email impossible.'
    return new NextResponse(message, {
      headers: privateHeaders,
      status: 422,
    })
  }
}
