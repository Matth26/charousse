import { getBrevoConfig } from '@/lib/brevo/client'
import { LOCK_DURATION_MS } from '@/lib/brevo/lock'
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

  if (issue.brevoSyncState === 'syncing') {
    const lockedAt = issue.brevoSyncLockAt ? Date.parse(issue.brevoSyncLockAt) : NaN
    if (Date.now() - lockedAt < LOCK_DURATION_MS) return { ...base, state: 'syncing' }
    // The Worker died mid-sync (crash, timeout): the lock has expired, so let editors retry.
    return {
      ...base,
      lastError: 'La synchronisation précédente a été interrompue. Vérifiez Brevo puis relancez la synchronisation.',
      state: issue.brevoSyncedAt ? 'stale' : 'error',
    }
  }
  if (issue.brevoSyncState === 'error') return { ...base, state: 'error' }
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
