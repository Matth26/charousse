export type SeasonalEmailHashInput = {
  html: string
  previewText: string | null
  senderID: number
  subject: string
}

function normalizeHTML(html: string) {
  return html.replace(/\r\n?/g, '\n').trim()
}

/**
 * Fingerprint the exact HTML sent to Brevo plus the non-HTML campaign
 * settings. This intentionally captures template, style and media-alt changes.
 */
export function stableSeasonalEmailInput(input: SeasonalEmailHashInput) {
  return {
    html: normalizeHTML(input.html),
    previewText: input.previewText,
    senderID: input.senderID,
    subject: input.subject,
  }
}

export async function computeSeasonalEmailHash(input: SeasonalEmailHashInput) {
  const bytes = new TextEncoder().encode(JSON.stringify(stableSeasonalEmailInput(input)))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('')
}
