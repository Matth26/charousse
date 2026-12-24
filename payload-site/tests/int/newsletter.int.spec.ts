import { requestBrevoNewsletterOptin } from '@/lib/brevo/client'
import { subscribeToNewsletter } from '@/lib/newsletter'
import { describe, expect, it, vi } from 'vitest'

function form(values: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

describe('newsletter subscription', () => {
  it('rejects an invalid email and ignores robots without calling Brevo', async () => {
    const optin = vi.fn()
    expect((await subscribeToNewsletter(form({ email: 'pas un email' }), optin)).ok).toBe(false)
    expect(
      (await subscribeToNewsletter(form({ email: 'a@example.test', website: 'spam' }), optin)).ok,
    ).toBe(true)
    expect(optin).not.toHaveBeenCalled()
  })

  it('asks Brevo for a double opt-in on the configured list', async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 204 }))
    const env = {
      BREVO_API_KEY: 'test-key',
      BREVO_DOI_TEMPLATE_ID: '5',
      BREVO_NEWSLETTER_LIST_ID: '3',
      BREVO_SENDER_ID: '17',
      PUBLIC_SITE_URL: 'https://charousse.test',
    }
    const result = await subscribeToNewsletter(form({ email: ' Camille@Example.test ' }), (email) =>
      requestBrevoNewsletterOptin(email, { env, fetchImpl: fetchImpl as unknown as typeof fetch }),
    )

    expect(result.ok).toBe(true)
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.brevo.com/v3/contacts/doubleOptinConfirmation')
    expect(JSON.parse(init.body as string)).toEqual({
      email: 'camille@example.test',
      includeListIds: [3],
      redirectionUrl: 'https://charousse.test/rubrique',
      templateId: 5,
    })
  })

  it('refuses to call Brevo when the list is not configured', async () => {
    await expect(
      requestBrevoNewsletterOptin('a@example.test', { env: { BREVO_API_KEY: 'k', BREVO_SENDER_ID: '1' } }),
    ).rejects.toThrow(/BREVO_NEWSLETTER_LIST_ID/)
  })
})
