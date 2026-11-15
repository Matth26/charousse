import { sendBrevoEmail } from '@/lib/brevo/client'
import { sendContactMessage } from '@/lib/contact'
import { describe, expect, it, vi } from 'vitest'

function form(values: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

const valid = {
  email: ' Camille@Example.test ',
  message: 'Bonjour,\nnous serions six.',
  name: 'Camille',
}

describe('contact form', () => {
  it('refuses incomplete messages and ignores robots without sending anything', async () => {
    const send = vi.fn()
    const missing = await sendContactMessage(form({ ...valid, message: ' ' }), 'to@example.test', send)
    expect(missing).toMatchObject({ errors: { message: expect.any(String) }, ok: false })

    const robot = await sendContactMessage(form({ ...valid, website: 'spam' }), 'to@example.test', send)
    expect(robot.ok).toBe(true)
    expect(send).not.toHaveBeenCalled()
  })

  it('emails the site address through Brevo, with the visitor as reply-to', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"messageId":"1"}', { status: 201 }))
    const config = { apiBaseURL: 'https://api.brevo.com/v3', apiKey: 'k', senderID: 17 }
    const result = await sendContactMessage(form(valid), 'accueil@example.test', (message) =>
      sendBrevoEmail(message, { config, fetchImpl: fetchImpl as unknown as typeof fetch }),
    )

    expect(result.ok).toBe(true)
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    const body = JSON.parse(init.body as string)
    expect(body.to).toEqual([{ email: 'accueil@example.test' }])
    expect(body.sender).toEqual({ id: 17 })
    expect(body.replyTo).toEqual({ email: 'camille@example.test', name: 'Camille' })
    expect(body.subject).toBe('Message de Camille')
    expect(body.textContent).toContain('nous serions six.')
  })
})
