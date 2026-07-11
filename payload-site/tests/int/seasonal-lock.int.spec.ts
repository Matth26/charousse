import config from '@/payload.config'
import { acquireBrevoSyncLock, hasBrevoSyncLock, releaseBrevoSyncLock } from '@/lib/brevo/lock'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

describe('seasonal Brevo lock', () => {
  let payload: Payload
  let issueID: number

  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await payload.db.migrate()
    const issue = await payload.create({
      collection: 'seasonal-issues',
      data: { slug: `lock-${Date.now()}`, title: 'Verrou de test' },
      draft: true,
    })
    issueID = issue.id
  })

  afterAll(async () => {
    if (issueID) await payload.delete({ collection: 'seasonal-issues', id: issueID })
  })

  it('lets exactly one concurrent request acquire a lock', async () => {
    const [first, second] = await Promise.all([
      acquireBrevoSyncLock(issueID, { token: 'first-lock' }),
      acquireBrevoSyncLock(issueID, { token: 'second-lock' }),
    ])
    const winner = first || second
    const loser = first ? second : first

    expect(winner).not.toBeNull()
    expect(loser).toBeNull()
    expect(await hasBrevoSyncLock(issueID, winner!.token)).toBe(true)
    expect(await releaseBrevoSyncLock(issueID, 'not-the-owner')).toBe(false)
    expect(await releaseBrevoSyncLock(issueID, winner!.token)).toBe(true)
  })

  it('allows a lock to be recovered after expiry', async () => {
    const initial = await acquireBrevoSyncLock(issueID, { now: 1_000_000, token: 'expired-lock' })
    const recovered = await acquireBrevoSyncLock(issueID, { now: 1_000_000 + 2 * 60 * 1000 + 1, token: 'new-lock' })

    expect(initial).not.toBeNull()
    expect(recovered?.token).toBe('new-lock')
    await releaseBrevoSyncLock(issueID, 'new-lock')
  })
})
