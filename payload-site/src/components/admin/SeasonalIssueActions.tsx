'use client'

import { Button, toast, useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import './SeasonalIssueActions.scss'

type SyncStatus = {
  campaignID: number | null
  campaignStatus: string | null
  canUpdateRemote: boolean
  lastError: string | null
  state: 'error' | 'never' | 'stale' | 'synced' | 'syncing'
  syncedAt: string | null
}

const stateLabel: Record<SyncStatus['state'], string> = {
  error: 'À vérifier',
  never: 'Jamais synchronisé',
  stale: 'Modifications en attente',
  synced: 'À jour',
  syncing: 'Synchronisation…',
}

function formatDate(value: string | null) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

/** Protected server routes own the actual sync; this component only presents its state. */
export function SeasonalIssueActions() {
  const { id } = useDocumentInfo()
  const modified = useFormModified()
  const router = useRouter()
  const campaignID = useFormFields(([fields]) => fields?.brevoCampaignId?.value as number | null)
  const [syncing, setSyncing] = useState(false)
  const [status, setStatus] = useState<SyncStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const previewDisabled = !id || modified || syncing
  const syncDisabled = previewDisabled || Boolean(status?.campaignID && !status.canUpdateRemote)

  useEffect(() => {
    if (!id || modified) return
    let active = true
    void fetch(`/api/seasonal-issues/${id}/sync-status`, { cache: 'no-store' })
      .then(async (response) => {
        const payload = (await response.json()) as SyncStatus & { error?: string }
        if (!active) return
        if (!response.ok) {
          setStatusError(payload.error || 'État Brevo indisponible.')
          return
        }
        setStatus(payload)
        setStatusError(null)
      })
      .catch(() => {
        if (active) setStatusError('État Brevo indisponible.')
      })
    return () => {
      active = false
    }
  }, [id, modified])

  const synchronize = async () => {
    if (!id || modified || syncing || (status?.campaignID && !status.canUpdateRemote)) return
    if (!campaignID && !window.confirm('Créer un brouillon de campagne dans Brevo ?')) return

    setSyncing(true)
    try {
      const response = await fetch(`/api/seasonal-issues/${id}/sync-brevo`, {
        cache: 'no-store',
        method: 'POST',
      })
      const payload = (await response.json()) as {
        error?: string
        operation?: 'create' | 'update'
        status?: SyncStatus
        warning?: string
      }
      if (!response.ok) throw new Error(payload.error || 'Synchronisation Brevo impossible.')
      if (payload.status) setStatus(payload.status)
      toast.success(
        payload.operation === 'create'
          ? 'Brouillon Brevo créé. Terminez l’envoi dans Brevo.'
          : 'Brouillon Brevo mis à jour.',
      )
      if (payload.warning) toast.warning(payload.warning)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Synchronisation Brevo impossible.')
    } finally {
      setSyncing(false)
    }
  }

  if (!id) return null

  const isImmutable = Boolean(status?.campaignID && !status.canUpdateRemote)
  const visibleCampaignID = status?.campaignID || campaignID || null
  const statusText = modified
    ? 'Enregistrer d’abord'
    : statusError
      ? 'État indisponible'
      : isImmutable
        ? 'Campagne verrouillée'
        : status
          ? stateLabel[status.state]
          : 'Chargement…'
  const statusDetails = [
    status ? `Brevo : ${stateLabel[status.state]}` : null,
    visibleCampaignID ? `Campagne n°${visibleCampaignID}` : null,
    status?.campaignStatus ? `Statut distant : ${status.campaignStatus}` : null,
    formatDate(status?.syncedAt || null) ? `Dernière synchro : ${formatDate(status?.syncedAt || null)}` : null,
    status?.lastError ? `Dernière erreur : ${status.lastError}` : null,
    statusError,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <section aria-live="polite" className="seasonal-actions">
      <Button
        buttonStyle="secondary"
        disabled={previewDisabled}
        el="anchor"
        margin={false}
        newTab
        size="small"
        tooltip="Ouvrir l’aperçu du site dans un nouvel onglet"
        url={`/admin-preview/rubrique/${id}`}
      >
        Aperçu site
      </Button>
      <Button
        buttonStyle="secondary"
        disabled={previewDisabled}
        el="anchor"
        margin={false}
        newTab
        size="small"
        tooltip="Ouvrir l’aperçu de l’email dans un nouvel onglet"
        url={`/api/seasonal-issues/${id}/email-preview`}
      >
        Aperçu email
      </Button>
      <Button
        buttonStyle={syncDisabled ? 'secondary' : 'primary'}
        disabled={syncDisabled}
        margin={false}
        onClick={synchronize}
        size="small"
        tooltip={modified ? 'Enregistrez les modifications avant de synchroniser' : undefined}
        type="button"
      >
        {syncing ? 'Synchronisation…' : visibleCampaignID ? 'Mettre à jour Brevo' : 'Créer dans Brevo'}
      </Button>
      <span
        className={`seasonal-actions__status seasonal-actions__status--${modified ? 'pending' : status?.state || 'loading'}`}
        title={statusDetails || undefined}
      >
        <span aria-hidden="true" className="seasonal-actions__status-dot" />
        {statusText}
      </span>
    </section>
  )
}
