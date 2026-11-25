import type { CollectionConfig } from 'payload'

import { authenticated } from './access'

const trim = ({ value }: { value?: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value

export const Members: CollectionConfig = {
  slug: 'members',
  // Donnees personnelles : aucune lecture publique.
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['displayName', 'email', 'phone', 'updatedAt'],
    group: 'Association',
    listSearchableFields: ['displayName', 'lastName', 'firstName', 'email', 'phone'],
    useAsTitle: 'displayName',
  },
  defaultSort: ['lastName', 'firstName'],
  labels: { plural: 'Adhérents', singular: 'Adhérent' },
  hooks: {
    // memberships.member_id est NOT NULL mais la FK est ON DELETE SET NULL : sans ce nettoyage,
    // supprimer un adhérent (droit à l effacement) échoue sur SQLITE_CONSTRAINT_NOTNULL.
    beforeDelete: [
      async ({ id, req }) => {
        await req.payload.delete({
          collection: 'memberships',
          req,
          where: { member: { equals: id } },
        })
      },
    ],
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        const firstName = data.firstName ?? originalDoc?.firstName ?? ''
        const lastName = data.lastName ?? originalDoc?.lastName ?? ''
        data.displayName = `${firstName} ${String(lastName).toUpperCase()}`.trim()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'displayName',
      type: 'text',
      admin: { readOnly: true },
      index: true,
      label: 'Nom complet',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'firstName',
          type: 'text',
          hooks: { beforeValidate: [trim] },
          label: 'Prénom',
          required: true,
        },
        {
          name: 'lastName',
          type: 'text',
          hooks: { beforeValidate: [trim] },
          index: true,
          label: 'Nom',
          required: true,
        },
      ],
    },
    {
      name: 'birthDate',
      type: 'date',
      admin: { date: { displayFormat: 'dd/MM/yyyy', pickerAppearance: 'dayOnly' } },
      label: 'Date de naissance',
    },
    { name: 'address', type: 'textarea', label: 'Adresse' },
    {
      type: 'row',
      fields: [
        { name: 'postalCode', type: 'text', label: 'Code postal' },
        { name: 'city', type: 'text', label: 'Ville' },
      ],
    },
    { name: 'phone', type: 'text', label: 'Téléphone' },
    // Non unique : deux personnes peuvent partager une adresse familiale.
    {
      name: 'email',
      type: 'email',
      // En minuscules pour que les renouvellements en ligne retrouvent les fiches saisies à la main.
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
        ],
      },
      index: true,
      label: 'Email',
    },
    {
      name: 'privacyNoticeDeliveredAt',
      type: 'date',
      admin: { date: { displayFormat: 'dd/MM/yyyy', pickerAppearance: 'dayOnly' } },
      label: 'Information sur les données acceptée le',
    },
    {
      name: 'newsletterConsent',
      type: 'checkbox',
      defaultValue: false,
      label: 'Souhaite recevoir la newsletter',
    },
    { name: 'notes', type: 'textarea', label: 'Notes internes' },
  ],
}
