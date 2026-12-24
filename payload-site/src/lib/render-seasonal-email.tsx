import { render } from 'react-email'
import React from 'react'

import { SeasonalIssueEmail } from '@/emails/SeasonalIssueEmail'
import { EmailValidationError, getPublicSiteURL, toAbsoluteEmailURL } from '@/lib/email-url'
import type { SeasonalIssue } from '@/payload-types'

import { getSeasonalEmailImage } from '../emails/renderSeasonalBlocks'

const MAX_EMAIL_HTML_BYTES = 95 * 1024

export class SeasonalEmailRenderError extends Error {}

export type RenderedSeasonalEmail = {
  html: string
  publicIssueURL: string
}

export function getSeasonalEmailPreviewText(issue: SeasonalIssue) {
  return issue.emailPreviewText?.trim() || issue.emailIntro?.trim() || issue.excerpt
}

export async function renderSeasonalEmail(issue: SeasonalIssue): Promise<RenderedSeasonalEmail> {
  if (!issue.emailSubject?.trim()) {
    throw new SeasonalEmailRenderError('Renseignez un objet d’email avant la synchronisation Brevo.')
  }

  let html: string
  let publicIssueURL: string
  try {
    const siteURL = getPublicSiteURL()
    publicIssueURL = toAbsoluteEmailURL(`/rubrique/${issue.slug}`, siteURL)
    const hero = issue.heroImage ? getSeasonalEmailImage(issue.heroImage, siteURL) : null
    html = await render(
      <SeasonalIssueEmail hero={hero} issue={issue} publicIssueURL={publicIssueURL} siteURL={siteURL} />,
    )
  } catch (error) {
    if (error instanceof EmailValidationError) throw new SeasonalEmailRenderError(error.message)
    throw error
  }

  if (!html.includes('{{ mirror }}') || !html.includes('{{ unsubscribe }}')) {
    throw new SeasonalEmailRenderError('Le modèle email doit conserver les liens miroir et de désinscription Brevo.')
  }

  if (new TextEncoder().encode(html).byteLength > MAX_EMAIL_HTML_BYTES) {
    throw new SeasonalEmailRenderError('L’email dépasse 95 ko et risque d’être tronqué par Gmail.')
  }

  return { html, publicIssueURL }
}
