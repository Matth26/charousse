export type BrevoConfig = {
  apiBaseURL: string
  apiKey: string
  senderID: number
}

export type BrevoCampaignDraftInput = {
  htmlContent: string
  name: string
  previewText?: string | null
  subject: string
}

export type BrevoCampaign = {
  id: number
  scheduledAt?: string | null
  status: string
}

export class BrevoRequestError extends Error {
  ambiguous: boolean
  status: number

  constructor(message: string, options: { ambiguous?: boolean; status?: number } = {}) {
    super(message)
    this.ambiguous = options.ambiguous || false
    this.status = options.status || 0
  }
}

function cleanBaseURL(value: string) {
  const url = new URL(value)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('BREVO_API_BASE_URL doit utiliser http ou https.')
  }
  return url.toString().replace(/\/$/, '')
}

export function getBrevoConfig(env: Record<string, string | undefined> = process.env): BrevoConfig {
  const apiKey = env.BREVO_API_KEY?.trim()
  if (!apiKey) throw new Error('La variable BREVO_API_KEY est absente.')

  const senderID = Number(env.BREVO_SENDER_ID)
  if (!Number.isSafeInteger(senderID) || senderID <= 0) {
    throw new Error('BREVO_SENDER_ID doit être un identifiant numérique positif.')
  }

  try {
    return {
      apiBaseURL: cleanBaseURL(env.BREVO_API_BASE_URL || 'https://api.brevo.com/v3'),
      apiKey,
      senderID,
    }
  } catch {
    throw new Error('BREVO_API_BASE_URL doit être une URL valide.')
  }
}

async function responseJSON(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

export function toSafeBrevoError(response: Pick<Response, 'status'>): string {
  const { status } = response
  if (status === 401 || status === 403) return 'Brevo a refusé les identifiants configurés.'
  if (status === 404) return 'La campagne Brevo demandée est introuvable.'
  if (status === 429) return 'Brevo limite temporairement les requêtes. Réessayez plus tard.'
  if (status >= 500) return 'Brevo rencontre une erreur temporaire. Réessayez plus tard.'
  return `Brevo a refusé la requête (HTTP ${status}).`
}

function logBrevo(
  correlationID: string,
  operation: string,
  result: 'error' | 'success',
  startedAt: number,
  status?: number,
) {
  console.info(
    JSON.stringify({
      correlationID,
      durationMs: Date.now() - startedAt,
      event: 'brevo_campaign_request',
      operation,
      result,
      status,
    }),
  )
}

async function requestBrevo<T>(
  config: BrevoConfig,
  path: string,
  init: RequestInit,
  options: { ambiguousOnNetwork?: boolean; fetchImpl?: typeof fetch; operation?: string } = {},
): Promise<T> {
  const controller = new AbortController()
  const correlationID = crypto.randomUUID()
  const startedAt = Date.now()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  const fetchImpl = options.fetchImpl || fetch

  try {
    const response = await fetchImpl(`${config.apiBaseURL}${path}`, {
      ...init,
      headers: {
        accept: 'application/json',
        'api-key': config.apiKey,
        'content-type': 'application/json',
        ...init.headers,
      },
      signal: controller.signal,
    })

    if (!response.ok) {
      await responseJSON(response)
      const error = new BrevoRequestError(toSafeBrevoError(response), { status: response.status })
      logBrevo(correlationID, options.operation || init.method || 'request', 'error', startedAt, response.status)
      throw error
    }

    const result = (await responseJSON(response)) as T
    logBrevo(correlationID, options.operation || init.method || 'request', 'success', startedAt, response.status)
    return result
  } catch (error) {
    if (error instanceof BrevoRequestError) throw error
    const timeoutMessage = error instanceof DOMException && error.name === 'AbortError'
      ? 'Brevo n’a pas répondu dans le délai imparti.'
      : 'La connexion à Brevo a échoué.'
    logBrevo(correlationID, options.operation || init.method || 'request', 'error', startedAt)
    throw new BrevoRequestError(timeoutMessage, { ambiguous: options.ambiguousOnNetwork })
  } finally {
    clearTimeout(timeout)
  }
}

export async function createBrevoCampaignDraft(
  input: BrevoCampaignDraftInput,
  options: { config?: BrevoConfig; fetchImpl?: typeof fetch } = {},
): Promise<{ id: number }> {
  const config = options.config || getBrevoConfig()
  const result = await requestBrevo<{ id?: number }>(
    config,
    '/emailCampaigns',
    {
      body: JSON.stringify({
        htmlContent: input.htmlContent,
        mirrorActive: true,
        name: input.name,
        previewText: input.previewText || undefined,
        sender: { id: config.senderID },
        subject: input.subject,
        tag: 'rubrique-saisonniere',
      }),
      method: 'POST',
    },
    { ambiguousOnNetwork: true, fetchImpl: options.fetchImpl, operation: 'create' },
  )

  if (!Number.isSafeInteger(result?.id) || !result.id || result.id <= 0) {
    throw new BrevoRequestError('Brevo a répondu sans identifiant de campagne.', { ambiguous: true })
  }

  return { id: result.id }
}

export async function getBrevoCampaign(
  campaignID: number,
  options: { config?: BrevoConfig; fetchImpl?: typeof fetch } = {},
): Promise<BrevoCampaign> {
  const config = options.config || getBrevoConfig()
  const result = await requestBrevo<Partial<BrevoCampaign>>(
    config,
    `/emailCampaigns/${encodeURIComponent(campaignID)}?excludeHtmlContent=true`,
    { method: 'GET' },
    { fetchImpl: options.fetchImpl, operation: 'get' },
  )

  if (!Number.isSafeInteger(result?.id) || !result.id || typeof result.status !== 'string') {
    throw new BrevoRequestError('Brevo a renvoyé une campagne invalide.')
  }

  return { id: result.id, scheduledAt: result.scheduledAt, status: result.status }
}

export async function updateBrevoCampaignDraft(
  campaignID: number,
  input: BrevoCampaignDraftInput,
  options: { config?: BrevoConfig; fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const config = options.config || getBrevoConfig()
  await requestBrevo<null>(
    config,
    `/emailCampaigns/${encodeURIComponent(campaignID)}`,
    {
      body: JSON.stringify({
        htmlContent: input.htmlContent,
        mirrorActive: true,
        name: input.name,
        previewText: input.previewText || undefined,
        subject: input.subject,
        tag: 'rubrique-saisonniere',
      }),
      method: 'PUT',
    },
    { fetchImpl: options.fetchImpl, operation: 'update' },
  )
}

// Double opt-in : Brevo envoie le courriel de confirmation, le contact n entre dans la liste
// qu apres le clic.
export async function requestBrevoNewsletterOptin(
  email: string,
  options: { config?: BrevoConfig; env?: Record<string, string | undefined>; fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const env = options.env || process.env
  const listID = Number(env.BREVO_NEWSLETTER_LIST_ID)
  const templateID = Number(env.BREVO_DOI_TEMPLATE_ID)
  if (!(listID > 0) || !(templateID > 0) || !env.PUBLIC_SITE_URL) {
    throw new Error('La variable BREVO_NEWSLETTER_LIST_ID, BREVO_DOI_TEMPLATE_ID ou PUBLIC_SITE_URL est absente.')
  }

  await requestBrevo<unknown>(
    options.config || getBrevoConfig(env),
    '/contacts/doubleOptinConfirmation',
    {
      body: JSON.stringify({
        email,
        includeListIds: [listID],
        redirectionUrl: new URL('/rubrique', env.PUBLIC_SITE_URL).toString(),
        templateId: templateID,
      }),
      method: 'POST',
    },
    { fetchImpl: options.fetchImpl, operation: 'newsletter_optin' },
  )
}

export type BrevoEmailRecipient = string | { email: string; name?: string }

// Courriel transactionnel (contact, recepisse d adhesion), envoye avec l expediteur Brevo du site.
export async function sendBrevoEmail(
  message: {
    replyTo: { email: string; name: string }
    subject: string
    text: string
    to: BrevoEmailRecipient
  },
  options: { config?: BrevoConfig; fetchImpl?: typeof fetch; operation?: string } = {},
): Promise<void> {
  const config = options.config || getBrevoConfig()
  const recipient =
    typeof message.to === 'string'
      ? { email: message.to }
      : message.to.name
        ? { email: message.to.email, name: message.to.name }
        : { email: message.to.email }
  await requestBrevo<unknown>(
    config,
    '/smtp/email',
    {
      body: JSON.stringify({
        replyTo: message.replyTo,
        sender: { id: config.senderID },
        subject: message.subject,
        textContent: message.text,
        to: [recipient],
      }),
      method: 'POST',
    },
    { fetchImpl: options.fetchImpl, operation: options.operation || 'contact_email' },
  )
}
