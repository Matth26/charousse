import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'

import { maybeSendMembershipReceipt } from '@/lib/membership-receipt'
import { authenticated } from './access'

const dayOnly = { date: { displayFormat: 'dd/MM/yyyy', pickerAppearance: 'dayOnly' } } as const

export const Memberships: CollectionConfig = {
  slug: 'memberships',
  // Donnees personnelles : aucune lecture publique.
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['member', 'season', 'status', 'paymentStatus', 'amount', 'joinedAt'],
    group: 'Association',
    listSearchableFields: ['displayName', 'season'],
    useAsTitle: 'displayName',
  },
  defaultSort: ['-season', '-joinedAt'],
  // Une seule adhesion par personne et par annee civile.
  indexes: [{ fields: ['member', 'season'], unique: true }],
  labels: { plural: 'Adhésions', singular: 'Adhésion' },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) =>
        maybeSendMembershipReceipt({ doc, previousDoc, req }),
    ],
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        const doc = { ...originalDoc, ...data }

        if (doc.paymentStatus === 'paid' && !doc.paidAt) {
          throw new ValidationError({
            errors: [{ message: 'Indiquez la date de règlement.', path: 'paidAt' }],
          })
        }
        if (doc.paymentStatus === 'pending') {
          data.paidAt = null
          data.paymentReference = null
        }

        const memberID = typeof doc.member === 'object' ? doc.member?.id : doc.member
        if (memberID && doc.season) {
          const member = await req.payload.findByID({
            collection: 'members',
            depth: 0,
            id: memberID,
            req,
          })
          data.displayName = `${member.displayName}, ${doc.season}`

          const duplicate = await req.payload.find({
            collection: 'memberships',
            depth: 0,
            limit: 1,
            req,
            where: {
              and: [
                { member: { equals: memberID } },
                { season: { equals: doc.season } },
                ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
              ],
            },
          })
          if (duplicate.totalDocs > 0) {
            throw new ValidationError({
              errors: [
                { message: 'Cette personne a déjà une adhésion pour cette année.', path: 'season' },
              ],
            })
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'displayName',
      type: 'text',
      admin: { readOnly: true },
      label: 'Libellé',
    },
    {
      name: 'member',
      type: 'relationship',
      label: 'Adhérent',
      relationTo: 'members',
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'season',
          type: 'text',
          defaultValue: () => String(new Date().getFullYear()),
          index: true,
          label: 'Année',
          required: true,
          validate: (value: unknown) =>
            /^\d{4}$/.test(String(value ?? '')) ||
            'Année civile sur quatre chiffres, par exemple 2027.',
        },
        {
          name: 'joinedAt',
          type: 'date',
          admin: dayOnly,
          defaultValue: () => new Date().toISOString(),
          label: 'Date d’adhésion',
          required: true,
        },
      ],
    },
    {
      name: 'status',
      type: 'select',
      admin: { components: { Cell: '/components/admin/StatusCell' } },
      defaultValue: 'active',
      label: 'Statut',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Expirée', value: 'expired' },
        { label: 'Annulée', value: 'cancelled' },
      ],
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          type: 'number',
          label: 'Montant de la cotisation (€)',
          min: 0,
          required: true,
        },
        {
          name: 'paymentStatus',
          type: 'select',
          admin: { components: { Cell: '/components/admin/StatusCell' } },
          defaultValue: 'pending',
          label: 'Paiement',
          options: [
            { label: 'En attente', value: 'pending' },
            { label: 'Réglé', value: 'paid' },
            { label: 'Exonéré', value: 'exempt' },
            { label: 'Remboursé', value: 'refunded' },
          ],
          required: true,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'paymentMethod',
          type: 'select',
          label: 'Moyen de paiement',
          options: [
            { label: 'Espèces', value: 'cash' },
            { label: 'Chèque', value: 'cheque' },
            { label: 'Virement', value: 'transfer' },
            { label: 'Carte bancaire', value: 'card' },
            { label: 'Autre', value: 'other' },
          ],
        },
        { name: 'paidAt', type: 'date', admin: dayOnly, label: 'Date de règlement' },
      ],
    },
    // Reference interne seulement, jamais de coordonnees bancaires.
    {
      name: 'paymentReference',
      type: 'text',
      admin: { description: 'Référence interne du règlement, sans coordonnées bancaires.' },
      label: 'Référence du règlement',
    },
    {
      name: 'source',
      type: 'select',
      admin: { readOnly: true },
      defaultValue: 'admin',
      label: 'Origine',
      options: [
        { label: 'Saisie dans l’administration', value: 'admin' },
        { label: 'Formulaire du site', value: 'website' },
      ],
    },
    {
      name: 'receiptSentAt',
      type: 'date',
      access: { create: () => false, update: () => false },
      admin: {
        date: { displayFormat: 'dd/MM/yyyy HH:mm' },
        description:
          'Renseigné automatiquement lors de l’envoi du récépissé d’adhésion par courriel.',
        readOnly: true,
      },
      label: 'Récépissé envoyé le',
    },
    { name: 'notes', type: 'textarea', label: 'Notes internes' },
  ],
}
