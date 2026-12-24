import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { SeasonalIssue, User } from '@/payload-types'

import {
  BrevoRequestError,
  createBrevoCampaignDraft,
  getBrevoCampaign,
  getBrevoConfig,
  updateBrevoCampaignDraft,
  type BrevoCampaign,
  type BrevoCampaignDraftInput,
} from './client'
import { acquireBrevoSyncLock, hasBrevoSyncLock, releaseBrevoSyncLock } from './lock'
import { SeasonalEmailRenderError, getSeasonalEmailPreviewText, renderSeasonalEmail } from '../render-seasonal-email'
import { computeSeasonalEmailHash } from '../seasonal-email-hash'
import { getSeasonalIssueDraftByID } from '../seasonal-issues'
import { getSeasonalIssueSyncStatus, type SeasonalIssueSyncStatus } from '../seasonal-sync-status'

export class BrevoSyncConflictError extends Error {}
/** Sync failure whose message has already been reduced to safe, editor-facing French text. */
export class BrevoSyncError extends Error {}

export type BrevoCampaignClient = {
  createDraft: (input: BrevoCampaignDraftInput) => Promise<{ id: number }>
  getCampaign: (campaignID: number) => Promise<BrevoCampaign>
  updateDraft: (campaignID: number, input: BrevoCampaignDraftInput) => Promise<void>
}

const defaultBrevoCampaignClient: BrevoCampaignClient = {
  createDraft: createBrevoCampaignDraft,
  getCampaign: getBrevoCampaign,
  updateDraft: updateBrevoCampaignDraft,
}

function campaignName(issue: SeasonalIssue) {
  return `Rubrique saisonnière — ${issue.title}`
}

function toSafeSyncError(error: unknown) {
  if (error instanceof BrevoSyncConflictError || error instanceof SeasonalEmailRenderError) return error.message
  if (error instanceof BrevoRequestError) {
    return error.ambiguous
      ? 'La création Brevo a peut-être abouti. Vérifiez Brevo avant de créer un nouveau brouillon.'
      : error.message
  }
  if (error instanceof Error && /^(La variable BREVO_|BREVO_API_BASE_URL)/.test(error.message)) {
    return error.message
  }
  return 'La synchronisation Brevo a échoué. Réessayez ou contactez un administrateur.'
}

async function updateDraftTechnicalFields(id: number, data: Record<string, unknown>, user: User) {
  const payload = await getPayload({ config: configPromise })
  return payload.update({
    collection: 'seasonal-issues',
    data,
    draft: true,
    id,
    overrideAccess: true,
    user,
  })
}

async function releaseLockSafely(id: number, token: string) {
  try {
    await releaseBrevoSyncLock(id, token)
  } catch {
    console.error(JSON.stringify({ event: 'seasonal_brevo_lock_release_failed', issueID: id }))
  }
}

async function assertLockOwner(id: number, token: string) {
  if (!(await hasBrevoSyncLock(id, token))) {
    throw new BrevoSyncConflictError('La synchronisation a perdu son verrou. Vérifiez Brevo avant de réessayer.')
  }
}

export type SeasonalIssueSyncResult = {
  campaignID: number
  operation: 'create' | 'update'
  status: SeasonalIssueSyncStatus
  warning?: string
}

export async function syncSeasonalIssueToBrevo(
  id: number,
  user: User,
  client: BrevoCampaignClient = defaultBrevoCampaignClient,
): Promise<SeasonalIssueSyncResult> {
  // Verify the user's read access before creating any coordination state.
  const initial = await getSeasonalIssueDraftByID(id, user)
  if (!initial) throw new BrevoSyncConflictError('Cette rubrique est introuvable ou n’est plus accessible.')

  const lock = await acquireBrevoSyncLock(id)
  if (!lock) {
    throw new BrevoSyncConflictError('Une synchronisation est déjà en cours. Réessayez dans quelques instants.')
  }

  let remotelyCreatedCampaignID: number | null = null
  let createdCampaignPersisted = false

  try {
    await updateDraftTechnicalFields(
      id,
      {
        brevoLastError: null,
        brevoSyncLockAt: lock.acquiredAt,
        brevoSyncLockToken: lock.token,
        brevoSyncState: 'syncing',
      },
      user,
    )

    const locked = await getSeasonalIssueDraftByID(id, user)
    if (!locked) throw new BrevoSyncConflictError('Cette rubrique est introuvable ou n’est plus accessible.')
    await assertLockOwner(id, lock.token)

    const config = getBrevoConfig()
    const rendered = await renderSeasonalEmail(locked)
    const previewText = getSeasonalEmailPreviewText(locked)
    const contentHash = await computeSeasonalEmailHash({
      html: rendered.html,
      previewText,
      senderID: config.senderID,
      subject: locked.emailSubject || locked.title,
    })
    const input: BrevoCampaignDraftInput = {
      htmlContent: rendered.html,
      name: campaignName(locked),
      previewText,
      subject: locked.emailSubject || locked.title,
    }

    await assertLockOwner(id, lock.token)
    let campaignID = locked.brevoCampaignId || undefined
    let operation: 'create' | 'update'

    if (campaignID) {
      const remote = await client.getCampaign(campaignID)
      await assertLockOwner(id, lock.token)
      if (remote.status !== 'draft') {
        await updateDraftTechnicalFields(id, { brevoCampaignStatus: remote.status }, user)
        throw new BrevoSyncConflictError(
          'Cette campagne n’est plus un brouillon Brevo. Aucun contenu n’a été écrasé.',
        )
      }
      await client.updateDraft(campaignID, input)
      operation = 'update'
    } else {
      const created = await client.createDraft(input)
      campaignID = created.id
      remotelyCreatedCampaignID = campaignID
      operation = 'create'
      // Persist the new ID right away so a later failure cannot orphan the Brevo draft.
      await updateDraftTechnicalFields(id, { brevoCampaignId: campaignID, brevoCampaignStatus: 'draft' }, user)
      createdCampaignPersisted = true
    }

    await assertLockOwner(id, lock.token)
    const syncedAt = new Date().toISOString()
    await updateDraftTechnicalFields(
      id,
      {
        brevoCampaignId: campaignID,
        brevoCampaignStatus: 'draft',
        brevoContentHash: contentHash,
        brevoLastError: null,
        brevoSyncedAt: syncedAt,
        brevoSyncLockAt: null,
        brevoSyncLockToken: null,
        brevoSyncState: 'synced',
      },
      user,
    )

    const status: SeasonalIssueSyncStatus = {
      campaignID,
      campaignStatus: 'draft',
      canUpdateRemote: true,
      lastError: null,
      state: 'synced',
      syncedAt,
    }

    return {
      campaignID,
      operation,
      status,
      warning:
        initial._status === 'published'
          ? undefined
          : 'La rubrique est encore en brouillon : publiez-la avant l’envoi final dans Brevo.',
    }
  } catch (error) {
    const safeError = toSafeSyncError(error)
    let lockStillOwned = false
    try {
      lockStillOwned = await hasBrevoSyncLock(id, lock.token)
      if (lockStillOwned) {
        await updateDraftTechnicalFields(
          id,
          {
            ...(remotelyCreatedCampaignID && !createdCampaignPersisted
              ? { brevoCampaignId: remotelyCreatedCampaignID, brevoCampaignStatus: 'draft' }
              : {}),
            brevoLastError: safeError,
            brevoSyncLockAt: null,
            brevoSyncLockToken: null,
            brevoSyncState: 'error',
          },
          user,
        )
        createdCampaignPersisted = true
      }
    } catch {
      console.error(JSON.stringify({ event: 'seasonal_brevo_sync_failure_not_persisted', issueID: id }))
    }
    if (remotelyCreatedCampaignID && !createdCampaignPersisted) {
      console.error(
        JSON.stringify({
          campaignID: remotelyCreatedCampaignID,
          event: 'seasonal_brevo_reconciliation_required',
          issueID: id,
        }),
      )
    }
    throw error instanceof BrevoSyncConflictError ? error : new BrevoSyncError(safeError)
  } finally {
    await releaseLockSafely(id, lock.token)
  }
}

export { getSeasonalIssueSyncStatus }
