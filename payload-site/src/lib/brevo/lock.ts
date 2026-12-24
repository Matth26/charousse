import configPromise from '@payload-config'
import { sql } from '@payloadcms/db-d1-sqlite'
import { getPayload } from 'payload'

const LOCK_DURATION_MS = 2 * 60 * 1000

type QueryResult = {
  meta?: { changes?: number }
  results?: Array<{ token?: string }>
}

export type BrevoSyncLock = {
  acquiredAt: string
  token: string
}

function expirationDate(now: number) {
  return new Date(now - LOCK_DURATION_MS).toISOString()
}

/**
 * Acquires the per-issue lock with a single D1 statement. The lock table is
 * deliberately separate from Payload's version tables: it is coordination
 * state, not editorial content, and must not participate in draft snapshots.
 */
export async function acquireBrevoSyncLock(
  issueID: number,
  options: { now?: number; token?: string } = {},
): Promise<BrevoSyncLock | null> {
  const payload = await getPayload({ config: configPromise })
  const now = options.now ?? Date.now()
  const acquiredAt = new Date(now).toISOString()
  const token = options.token ?? crypto.randomUUID()
  const result = (await payload.db.drizzle.run(sql`
    INSERT INTO seasonal_issue_brevo_locks (issue_id, token, locked_at)
    VALUES (${issueID}, ${token}, ${acquiredAt})
    ON CONFLICT(issue_id) DO UPDATE SET
      token = excluded.token,
      locked_at = excluded.locked_at
    WHERE seasonal_issue_brevo_locks.locked_at < ${expirationDate(now)}
  `)) as QueryResult

  return result.meta?.changes === 1 ? { acquiredAt, token } : null
}

export async function hasBrevoSyncLock(issueID: number, token: string): Promise<boolean> {
  const payload = await getPayload({ config: configPromise })
  const result = (await payload.db.drizzle.run(sql`
    SELECT token FROM seasonal_issue_brevo_locks
    WHERE issue_id = ${issueID} AND token = ${token}
  `)) as QueryResult

  return result.results?.[0]?.token === token
}

/** Releases only the lock owned by this request. */
export async function releaseBrevoSyncLock(issueID: number, token: string): Promise<boolean> {
  const payload = await getPayload({ config: configPromise })
  const result = (await payload.db.drizzle.run(sql`
    DELETE FROM seasonal_issue_brevo_locks
    WHERE issue_id = ${issueID} AND token = ${token}
  `)) as QueryResult

  return result.meta?.changes === 1
}

export { LOCK_DURATION_MS }
