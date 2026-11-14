import config from '@/payload.config'
import { createMembershipRequest, currentSeason } from '@/lib/membership-request'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const email = `adhesion-${Date.now()}@example.test`

function form(overrides: Record<string, string> = {}) {
  const data = new FormData()
  const values = {
    address: '1 rue du Test',
    amount: '10',
    city: 'Crest',
    email,
    firstName: 'Camille',
    lastName: 'Dupont',
    paymentMethod: 'card',
    postalCode: '26400',
    privacy: 'on',
    statutes: 'on',
    ...overrides,
  }
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

describe('membership request', () => {
  let payload: Payload

  const members = () =>
    payload.find({ collection: 'members', depth: 0, where: { email: { equals: email } } })

  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await payload.db.migrate()
  })

  afterAll(async () => {
    const { docs } = await members()
    for (const member of docs) {
      await payload.delete({
        collection: 'memberships',
        where: { member: { equals: member.id } },
      })
      await payload.delete({ collection: 'members', id: member.id })
    }
  })

  it('rejects incomplete or too small card requests without creating anything', async () => {
    const missing = await createMembershipRequest(payload, form({ firstName: '', privacy: '' }))
    expect(missing).toMatchObject({ ok: false })
    expect(missing.ok === false && Object.keys(missing.errors).sort()).toEqual([
      'firstName',
      'privacy',
    ])

    const small = await createMembershipRequest(payload, form({ amount: '3' }))
    expect(small.ok === false && small.errors.amount).toContain('5')

    const bot = await createMembershipRequest(payload, form({ website: 'spam' }))
    expect(bot.ok).toBe(true)
    expect((await members()).totalDocs).toBe(0)
  })

  it('creates one member and one pending membership per civil year', async () => {
    expect(await createMembershipRequest(payload, form())).toEqual({
      ok: true,
      paymentMethod: 'card',
    })
    // Meme personne, casse differente : pas de doublon.
    expect(
      (await createMembershipRequest(payload, form({ firstName: 'camille', lastName: 'DUPONT' })))
        .ok,
    ).toBe(true)

    const { docs } = await members()
    expect(docs).toHaveLength(1)
    expect(docs[0].displayName).toBe('Camille DUPONT')

    const memberships = await payload.find({
      collection: 'memberships',
      depth: 0,
      where: { member: { equals: docs[0].id } },
    })
    expect(memberships.docs).toHaveLength(1)
    expect(memberships.docs[0]).toMatchObject({
      amount: 10,
      paymentStatus: 'pending',
      season: currentSeason(),
      source: 'website',
    })

    await expect(
      payload.create({
        collection: 'memberships',
        data: {
          amount: 10,
          joinedAt: new Date().toISOString(),
          paymentStatus: 'pending',
          status: 'active',
          member: docs[0].id,
          season: currentSeason(),
        },
      }),
    ).rejects.toThrow()
  })

  it('keeps members and memberships private', async () => {
    for (const collection of ['members', 'memberships'] as const) {
      await expect(payload.find({ collection, overrideAccess: false })).rejects.toThrow()
    }
  })
})
