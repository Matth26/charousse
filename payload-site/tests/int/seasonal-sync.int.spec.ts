import config from '@/payload.config'
import { syncSeasonalIssueToBrevo, type BrevoCampaignClient } from '@/lib/brevo/sync'
import type { User } from '@/payload-types'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/render-seasonal-email', () => ({
  SeasonalEmailRenderError: class SeasonalEmailRenderError extends Error {},
  getSeasonalEmailPreviewText: () => 'Préheader de test',
  renderSeasonalEmail: async () => ({ html: '<html><body>email de test</body></html>', publicIssueURL: 'https://charousse.test/rubrique/test' }),
}))

describe('seasonal Brevo synchronization', () => {
  let payload: Payload
  let user: User
  let issueID: number
  const previousBrevoAPIKey = process.env.BREVO_API_KEY
  const previousBrevoSenderID = process.env.BREVO_SENDER_ID

  beforeAll(async () => {
    process.env.BREVO_API_KEY = 'test-key'
    process.env.BREVO_SENDER_ID = '17'
    payload = await getPayload({ config: await config })
    await payload.db.migrate()
    const createdUser = await payload.create({
      collection: 'users',
      data: { email: `seasonal-sync-${Date.now()}@example.test`, password: 'test-password' },
    })
    user = { ...createdUser, collection: 'users' }
    const issue = await payload.create({
      collection: 'seasonal-issues',
      data: { slug: `sync-${Date.now()}`, title: 'Synchronisation de test' },
      draft: true,
    })
    issueID = issue.id
  })

  afterAll(async () => {
    if (issueID) await payload.delete({ collection: 'seasonal-issues', id: issueID })
    if (user?.id) await payload.delete({ collection: 'users', id: user.id })
    if (previousBrevoAPIKey === undefined) delete process.env.BREVO_API_KEY
    else process.env.BREVO_API_KEY = previousBrevoAPIKey
    if (previousBrevoSenderID === undefined) delete process.env.BREVO_SENDER_ID
    else process.env.BREVO_SENDER_ID = previousBrevoSenderID
  })

  it('creates once, then updates the same draft campaign', async () => {
    const client: BrevoCampaignClient = {
      createDraft: vi.fn(async () => ({ id: 91 })),
      getCampaign: vi.fn(async () => ({ id: 91, status: 'draft' })),
      updateDraft: vi.fn(async () => undefined),
    }

    const created = await syncSeasonalIssueToBrevo(issueID, user, client)
    const updated = await syncSeasonalIssueToBrevo(issueID, user, client)

    expect(created).toMatchObject({ campaignID: 91, operation: 'create', status: { state: 'synced' } })
    expect(updated).toMatchObject({ campaignID: 91, operation: 'update', status: { state: 'synced' } })
    expect(client.createDraft).toHaveBeenCalledOnce()
    expect(client.updateDraft).toHaveBeenCalledOnce()
  })

  it('records a non-draft remote status without overwriting the campaign', async () => {
    const client: BrevoCampaignClient = {
      createDraft: vi.fn(async () => ({ id: 91 })),
      getCampaign: vi.fn(async () => ({ id: 91, status: 'scheduled' })),
      updateDraft: vi.fn(async () => undefined),
    }

    await expect(syncSeasonalIssueToBrevo(issueID, user, client)).rejects.toThrow(/plus un brouillon/)
    const issue = await payload.findByID({ collection: 'seasonal-issues', draft: true, id: issueID })
    expect(issue.brevoCampaignStatus).toBe('scheduled')
    expect(client.updateDraft).not.toHaveBeenCalled()
  })
})
