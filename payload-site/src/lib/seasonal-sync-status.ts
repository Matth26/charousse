import { getBrevoConfig } from '@/lib/brevo/client'
import { renderSeasonalEmail, getSeasonalEmailPreviewText } from '@/lib/render-seasonal-email'
import { computeSeasonalEmailHash } from '@/lib/seasonal-email-hash'
import type { SeasonalIssue } from '@/payload-types'

export type SeasonalIssueSyncStatus = {
  campaignID: number | null
  campaignStatus: string | null
  canUpdateRemote: boolean
  lastError: string | null
  state: 'error' | 'never' | 'stale' | 'synced' | 'syncing'
  syncedAt: string | null
}

export async function getSeasonalIssueSyncStatus(issue: SeasonalIssue): Promise<SeasonalIssueSyncStatus> {
  const campaignID = issue.brevoCampaignId || null
  const campaignStatus = issue.brevoCampaignStatus || null
  const base = {
    campaignID,
    campaignStatus,
    canUpdateRemote: !campaignID || campaignStatus === null || campaignStatus === 'draft',
    lastError: issue.brevoLastError || null,
    syncedAt: issue.brevoSyncedAt || null,
  }

  if (issue.brevoSyncState === 'syncing' || issue.brevoSyncState === 'error') {
    return { ...base, state: issue.brevoSyncState }
  }
  if (!campaignID) return { ...base, state: 'never' }

  const [rendered, config] = await Promise.all([renderSeasonalEmail(issue), Promise.resolve(getBrevoConfig())])
  const hash = await computeSeasonalEmailHash({
    html: rendered.html,
    previewText: getSeasonalEmailPreviewText(issue),
    senderID: config.senderID,
    subject: issue.emailSubject || issue.title,
  })

  return { ...base, state: hash === issue.brevoContentHash ? 'synced' : 'stale' }
}
