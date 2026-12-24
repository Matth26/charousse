import { GRAPHQL_POST } from '@payloadcms/next/routes'
import { getPayload, handleEndpoints, Payload } from 'payload'
import sharp from 'sharp'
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

  it('lets browsers cache public media files', async () => {
    const data = await sharp({
      create: { background: '#fff', channels: 3, height: 8, width: 8 },
    })
      .png()
      .toBuffer()
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Test de cache' },
      file: { data, mimetype: 'image/png', name: 'cache-test.png', size: data.length },
    })

    try {
      const response = await handleEndpoints({
        config,
        request: new Request(`http://localhost:3000/api/media/file/${media.filename}`),
      })
      await response.arrayBuffer()

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('image/png')
      expect(response.headers.get('Cache-Control')).toBe(
        'public, max-age=86400, stale-while-revalidate=604800',
      )
    } finally {
      await payload.delete({ collection: 'media', id: media.id })
    }
  })

  it('answers GraphQL requests with a 404', async () => {
    const response = await GRAPHQL_POST(config)(
      new Request('http://localhost:3000/api/graphql', {
        body: JSON.stringify({ query: '{ __typename }' }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      }),
    )

    expect(response.status).toBe(404)
  })
})
