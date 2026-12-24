import { Button } from '@payloadcms/ui'
import Link from 'next/link'
import type { ServerProps, Where } from 'payload'
import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { formatStageDateRange } from '@/lib/dates'

import './Dashboard.scss'

// Adhesions actives dont le reglement n est pas encore enregistre.
const pendingMemberships: Where = {
  or: [{ and: [{ status: { equals: 'active' } }, { paymentStatus: { equals: 'pending' } }] }],
}

const pendingMembershipsQuery = new URLSearchParams({
  'where[or][0][and][0][status][equals]': 'active',
  'where[or][0][and][1][paymentStatus][equals]': 'pending',
}).toString()

/** Accueil de l'administration : raccourcis et points a suivre. Une requete en erreur n'affecte que son bloc. */
export default async function Dashboard({ payload, user }: ServerProps) {
  const adminURL = (path: `/${string}`) =>
    formatAdminURL({ adminRoute: payload.config.routes.admin, path })
  const settle = <T,>(query: Promise<T>) =>
    query.catch((error: unknown): null => {
      payload.logger.error({ err: error, msg: 'Tableau de bord : requête impossible' })
      return null
    })

  const now = new Date()
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString()

  const [memberships, stages, issues] = await Promise.all([
    settle(
      payload.count({
        collection: 'memberships',
        overrideAccess: false,
        user,
        where: pendingMemberships,
      }),
    ),
    settle(
      payload.find({
        collection: 'stages',
        depth: 0,
        limit: 5,
        overrideAccess: false,
        sort: 'startDate',
        user,
        where: {
          and: [
            { status: { not_in: ['cancelled', 'archived'] } },
            {
              or: [
                { endDate: { greater_than_equal: today } },
                {
                  and: [
                    { endDate: { exists: false } },
                    { startDate: { greater_than_equal: today } },
                  ],
                },
              ],
            },
          ],
        },
      }),
    ),
    settle(
      payload.find({
        collection: 'seasonal-issues',
        depth: 0,
        // Derniere version enregistree, brouillon compris, comme dans l editeur.
        draft: true,
        limit: 10,
        overrideAccess: false,
        sort: '-updatedAt',
        user,
        where: { _status: { equals: 'draft' } },
      }),
    ),
  ])

  const unavailable = <p className="admin-home__muted">Indisponible pour le moment.</p>

  return (
    <section className="admin-home">
      <div className="admin-home__shortcuts">
        <Button
          buttonStyle="secondary"
          el="link"
          margin={false}
          size="small"
          url={adminURL('/collections/stages/create')}
        >
          Nouveau stage
        </Button>
        <Button
          buttonStyle="secondary"
          el="link"
          margin={false}
          size="small"
          url={adminURL('/collections/memberships/create')}
        >
          Nouvelle adhésion
        </Button>
        <Button
          buttonStyle="secondary"
          el="link"
          margin={false}
          size="small"
          url={adminURL('/collections/pages/create')}
        >
          Nouvelle page
        </Button>
      </div>

      <div className="admin-home__blocks">
        <div className="admin-home__block">
          <h2 className="admin-home__title">Adhésions à traiter</h2>
          {!memberships ? (
            unavailable
          ) : memberships.totalDocs === 0 ? (
            <p className="admin-home__muted">Aucune adhésion en attente de règlement.</p>
          ) : (
            <p>
              <Link href={`${adminURL('/collections/memberships')}?${pendingMembershipsQuery}`}>
                {memberships.totalDocs} {memberships.totalDocs > 1 ? 'adhésions' : 'adhésion'} en
                attente de règlement
              </Link>
            </p>
          )}
        </div>

        <div className="admin-home__block">
          <h2 className="admin-home__title">Prochains stages</h2>
          {!stages ? (
            unavailable
          ) : stages.docs.length === 0 ? (
            <p className="admin-home__muted">Aucun stage à venir.</p>
          ) : (
            <ul className="admin-home__list">
              {stages.docs.map((stage) => (
                <li key={stage.id}>
                  <Link href={adminURL(`/collections/stages/${stage.id}`)}>{stage.title}</Link>
                  <span className="admin-home__muted">
                    {formatStageDateRange(stage.startDate, stage.endDate)}
                    {stage.status === 'draft' ? ' · Brouillon' : null}
                    {stage.status === 'full' ? ' · Complet' : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!issues || issues.docs.length > 0 ? (
          <div className="admin-home__block">
            <h2 className="admin-home__title">Rubriques en brouillon</h2>
            {!issues ? (
              unavailable
            ) : (
              <ul className="admin-home__list">
                {issues.docs.map((issue) => (
                  <li key={issue.id}>
                    <Link href={adminURL(`/collections/seasonal-issues/${issue.id}`)}>
                      {issue.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}
