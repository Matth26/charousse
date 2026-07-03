import type { CollectionConfig } from 'payload'

const statusOptions = [
  { label: 'Brouillon', value: 'draft' },
  { label: 'Publie', value: 'published' },
  { label: 'Complet', value: 'full' },
  { label: 'Annule', value: 'cancelled' },
  { label: 'Archive', value: 'archived' },
]

export const Stages: CollectionConfig = {
  slug: 'stages',
  access: {
    read: () => true,
  },
  admin: {
    defaultColumns: ['title', 'startDate', 'endDate', 'status'],
    group: 'Stages',
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Titre',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      admin: {
        description: 'Utilise dans l URL publique: /stages/mon-stage',
      },
      index: true,
      label: 'Slug',
      required: true,
      unique: true,
    },
    {
      name: 'summary',
      type: 'textarea',
      label: 'Resume court',
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Description',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          type: 'date',
          admin: {
            date: {
              pickerAppearance: 'dayOnly',
            },
            width: '50%',
          },
          label: 'Date de debut',
          required: true,
        },
        {
          name: 'endDate',
          type: 'date',
          admin: {
            date: {
              pickerAppearance: 'dayOnly',
            },
            width: '50%',
          },
          label: 'Date de fin',
        },
      ],
    },
    {
      name: 'organizer',
      type: 'relationship',
      label: 'Organisateur',
      relationTo: 'organizers',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          type: 'number',
          admin: {
            description: 'Montant en euros, si connu.',
            width: '50%',
          },
          label: 'Prix',
        },
        {
          name: 'capacity',
          type: 'number',
          admin: {
            description: 'Nombre de places disponibles.',
            width: '50%',
          },
          label: 'Capacite',
        },
      ],
    },
    {
      name: 'mainImage',
      type: 'upload',
      label: 'Image principale',
      relationTo: 'media',
    },
    {
      name: 'gallery',
      type: 'upload',
      hasMany: true,
      label: 'Galerie',
      relationTo: 'media',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          type: 'select',
          admin: {
            width: '50%',
          },
          defaultValue: 'draft',
          label: 'Statut',
          options: statusOptions,
          required: true,
        },
        {
          name: 'enableOnlinePayment',
          type: 'checkbox',
          admin: {
            width: '50%',
          },
          defaultValue: false,
          label: 'Paiement en ligne',
        },
      ],
    },
    {
      name: 'seo',
      type: 'group',
      label: 'SEO',
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Titre SEO',
        },
        {
          name: 'description',
          type: 'textarea',
          label: 'Description SEO',
        },
      ],
    },
  ],
}
