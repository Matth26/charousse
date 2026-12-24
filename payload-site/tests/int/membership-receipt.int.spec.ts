import config from '@/payload.config'
import { EMAIL } from '@/lib/site'
import type { SiteSetting } from '@/payload-types'
import { getPayload, type Payload } from 'payload'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

describe('membership receipt email', () => {
  let payload: Payload
  let expectedReplyToEmail: string
  const createdMemberIDs: number[] = []
  const runID = Date.now()

  const previousEnv = {
    BREVO_API_BASE_URL: process.env.BREVO_API_BASE_URL,
    BREVO_API_KEY: process.env.BREVO_API_KEY,
    BREVO_SENDER_ID: process.env.BREVO_SENDER_ID,
  }

  beforeAll(async () => {
    process.env.BREVO_API_BASE_URL = 'https://brevo.test/v3'
    process.env.BREVO_API_KEY = 'test-key'
    process.env.BREVO_SENDER_ID = '17'
    payload = await getPayload({ config: await config })
    await payload.db.migrate()

    const settings = (await payload.findGlobal({
      slug: 'site-settings' as never,
      depth: 0,
      overrideAccess: true,
    })) as SiteSetting | null
    expectedReplyToEmail = settings?.contactEmail?.trim() || EMAIL
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  afterAll(async () => {
    for (const memberID of createdMemberIDs) {
      await payload.delete({
        collection: 'memberships',
        where: { member: { equals: memberID } },
      })
      await payload.delete({ collection: 'members', id: memberID })
    }
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })

  async function createMember(overrides: { email?: string; firstName?: string; lastName?: string } = {}) {
    const member = await payload.create({
      collection: 'members',
      data: {
        email: overrides.email,
        firstName: overrides.firstName ?? 'Camille',
        lastName: overrides.lastName ?? 'Martin',
      },
    })
    createdMemberIDs.push(member.id)
    return member
  }

  it('sends one receipt email on transition to paid and stays idempotent on later saves', async () => {
    const fetchMock = vi.fn(async () => new Response('{"messageId":"m-1"}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const member = await createMember({ email: `receipt-transition-${runID}@example.test` })
    const created = await payload.create({
      collection: 'memberships',
      data: {
        amount: 15,
        joinedAt: '2026-04-10T09:00:00.000Z',
        member: member.id,
        paymentMethod: 'cheque',
        paymentStatus: 'pending',
        season: '2026',
        status: 'active',
      },
    })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(created.receiptSentAt).toBeFalsy()

    const paid = await payload.update({
      collection: 'memberships',
      data: {
        paidAt: '2026-04-12T10:00:00.000Z',
        paymentStatus: 'paid',
      },
      id: created.id,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(paid.receiptSentAt).toBeTruthy()

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://brevo.test/v3/smtp/email')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body as string) as {
      replyTo: { email: string; name: string }
      sender: { id: number }
      subject: string
      textContent: string
      to: { email: string; name?: string }[]
    }

    expect(body.sender).toEqual({ id: 17 })
    expect(body.replyTo).toEqual({
      email: expectedReplyToEmail,
      name: "Charousse Terre d'Avenir",
    })
    expect(body.to).toEqual([
      { email: `receipt-transition-${runID}@example.test`, name: 'Camille Martin' },
    ])
    expect(body.subject).toContain("Récépissé d'adhésion")
    expect(body.subject).toContain("Charousse Terre d'Avenir")
    expect(body.subject).toContain('2026')
    expect(body.textContent).toContain('Camille Martin')
    expect(body.textContent).toContain('2026')
    expect(body.textContent).toContain('15 €')
    expect(body.textContent).toContain('12/04/2026')
    expect(body.textContent).toContain("récépissé d'adhésion")
    expect(body.textContent).toContain("Charousse Terre d'Avenir")

    const combined = `${body.subject}\n${body.textContent}`.toLowerCase()
    expect(combined).not.toContain('reçu fiscal')
    expect(combined).not.toContain('recu fiscal')
    expect(combined).not.toContain('déduction fiscale')
    expect(combined).not.toContain('deduction fiscale')
    expect(combined).not.toContain('cerfa')

    const persisted = await payload.findByID({
      collection: 'memberships',
      depth: 0,
      id: created.id,
    })
    expect(persisted.receiptSentAt).toBe(paid.receiptSentAt)

    const updatedAgain = await payload.update({
      collection: 'memberships',
      data: { notes: 'Vérifié par la trésorerie' },
      id: created.id,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(updatedAgain.receiptSentAt).toBe(paid.receiptSentAt)
  })

  it('does not send receipts for non-paid or non-active memberships', async () => {
    const fetchMock = vi.fn(async () => new Response('{"messageId":"m-2"}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const member = await createMember({ email: `receipt-nonpaid-${runID}@example.test` })

    const exempt = await payload.create({
      collection: 'memberships',
      data: {
        amount: 0,
        joinedAt: '2026-01-10T09:00:00.000Z',
        member: member.id,
        paymentStatus: 'exempt',
        season: '2024',
        status: 'active',
      },
    })
    const refunded = await payload.create({
      collection: 'memberships',
      data: {
        amount: 10,
        joinedAt: '2026-01-10T09:00:00.000Z',
        member: member.id,
        paymentStatus: 'refunded',
        season: '2025',
        status: 'active',
      },
    })
    const cancelledPaid = await payload.create({
      collection: 'memberships',
      data: {
        amount: 10,
        joinedAt: '2026-01-10T09:00:00.000Z',
        member: member.id,
        paidAt: '2026-01-11T09:00:00.000Z',
        paymentStatus: 'paid',
        season: '2026',
        status: 'cancelled',
      },
    })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(exempt.receiptSentAt).toBeFalsy()
    expect(refunded.receiptSentAt).toBeFalsy()
    expect(cancelledPaid.receiptSentAt).toBeFalsy()
  })

  it('sends a receipt when a membership is created directly as active and paid', async () => {
    const fetchMock = vi.fn(async () => new Response('{"messageId":"m-3"}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const member = await createMember({
      email: `receipt-direct-${runID}@example.test`,
      firstName: 'Léo',
      lastName: 'Durand',
    })

    const created = await payload.create({
      collection: 'memberships',
      data: {
        amount: 20,
        joinedAt: '2026-05-03T09:00:00.000Z',
        member: member.id,
        paidAt: '2026-05-03T09:00:00.000Z',
        paymentMethod: 'transfer',
        paymentStatus: 'paid',
        season: '2026',
        status: 'active',
      },
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(created.receiptSentAt).toBeTruthy()

    const reloaded = await payload.findByID({
      collection: 'memberships',
      depth: 0,
      id: created.id,
    })
    expect(reloaded.receiptSentAt).toBe(created.receiptSentAt)
  })

  it('does not fail saves when Brevo errors and sends on a later save once Brevo recovers', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('{"message":"server error"}', { status: 500 }))
      .mockResolvedValueOnce(new Response('{"messageId":"m-4"}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const member = await createMember({ email: `receipt-retry-${runID}@example.test` })
    const membership = await payload.create({
      collection: 'memberships',
      data: {
        amount: 10,
        joinedAt: '2026-06-01T09:00:00.000Z',
        member: member.id,
        paymentStatus: 'pending',
        season: '2026',
        status: 'active',
      },
    })

    const paidWithFailure = await payload.update({
      collection: 'memberships',
      data: {
        paidAt: '2026-06-02T09:00:00.000Z',
        paymentStatus: 'paid',
      },
      id: membership.id,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(paidWithFailure.paymentStatus).toBe('paid')
    expect(paidWithFailure.receiptSentAt).toBeFalsy()

    const afterFailure = await payload.findByID({
      collection: 'memberships',
      depth: 0,
      id: membership.id,
    })
    expect(afterFailure.receiptSentAt).toBeFalsy()

    const retried = await payload.update({
      collection: 'memberships',
      data: { notes: 'Nouvelle tentative après erreur Brevo' },
      id: membership.id,
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(retried.receiptSentAt).toBeTruthy()

    const afterRecovery = await payload.findByID({
      collection: 'memberships',
      depth: 0,
      id: membership.id,
    })
    expect(afterRecovery.receiptSentAt).toBe(retried.receiptSentAt)
  })

  it('does not fail or call Brevo when the member has no email', async () => {
    const fetchMock = vi.fn(async () => new Response('{"messageId":"m-5"}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const member = await createMember({ firstName: 'Sans', lastName: 'Email' })
    const created = await payload.create({
      collection: 'memberships',
      data: {
        amount: 10,
        joinedAt: '2026-07-01T09:00:00.000Z',
        member: member.id,
        paidAt: '2026-07-01T09:00:00.000Z',
        paymentStatus: 'paid',
        season: '2026',
        status: 'active',
      },
    })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(created.paymentStatus).toBe('paid')
    expect(created.receiptSentAt).toBeFalsy()
  })
})
