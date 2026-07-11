import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('API', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
    await payload.db.migrate()
  })

  it('fetches users', async () => {
    const users = await payload.find({
      collection: 'users',
    })
    expect(users).toBeDefined()
  })

  it('fetches stages', async () => {
    const stages = await payload.find({
      collection: 'stages',
    })
    expect(stages).toBeDefined()
  })

  it('keeps a seasonal draft out of anonymous reads', async () => {
    const slug = `draft-access-${Date.now()}`
    const draft = await payload.create({
      collection: 'seasonal-issues',
      data: {
        slug,
        title: 'Brouillon de test',
      },
      draft: true,
    })

    try {
      const anonymous = await payload.find({
        collection: 'seasonal-issues',
        overrideAccess: false,
        where: { slug: { equals: slug } },
      })
      expect(anonymous.docs).toHaveLength(0)
    } finally {
      await payload.delete({ collection: 'seasonal-issues', id: draft.id })
    }
  })
})
