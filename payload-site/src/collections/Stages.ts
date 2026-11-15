import type { CollectionConfig } from 'payload'

const previewURL = (data: Record<string, unknown>) =>
  data.slug && (data.status === 'published' || data.status === 'full')
    ? `/stages/${encodeURIComponent(String(data.slug))}`
    : null

const statusOptions = [
  { label: 'Brouillon', value: 'draft' },
  { label: 'Publié', value: 'published' },
  { label: 'Complet', value: 'full' },
  { label: 'Annulé', value: 'cancelled' },
  { label: 'Archivé', value: 'archived' },
]

export const Stages: CollectionConfig = {
  slug: 'stages',
  access: {
    read: () => true,
  },
  admin: {
    defaultColumns: ['title', 'startDate', 'endDate', 'status'],
    group: 'Stages',
    livePreview: { url: ({ data }) => previewURL(data) },
    preview: previewURL,
    useAsTitle: 'title',
  },
  defaultSort: '-startDate',
  labels: { plural: 'Stages', singular: 'Stage' },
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
        description: 'Utilisé dans l’URL publique : /stages/mon-stage',
        position: 'sidebar',
      },
      index: true,
      label: 'Slug',
      required: true,
      unique: true,
    },
    {
      name: 'status',
      type: 'select',
      admin: {
        description: 'Seuls les stages publiés ou complets sont visibles sur le site et dans l’aperçu.',
        position: 'sidebar',
      },
      defaultValue: 'draft',
      label: 'Statut',
      options: statusOptions,
      required: true,
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contenu',
          fields: [
            {
              name: 'summary',
              type: 'textarea',
              label: 'Résumé court',
            },
            {
              name: 'description',
              type: 'richText',
              label: 'Description',
            },
            {
              name: 'organizer',
              type: 'relationship',
              label: 'Organisateur',
              relationTo: 'organizers',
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
          ],
        },
        {
          label: 'Dates et tarifs',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'startDate',
                  type: 'date',
                  admin: {
                    date: {
                      displayFormat: 'dd/MM/yyyy',
                      pickerAppearance: 'dayOnly',
                    },
                    width: '50%',
                  },
                  label: 'Date de début',
                  required: true,
                },
                {
                  name: 'endDate',
                  type: 'date',
                  admin: {
                    date: {
                      displayFormat: 'dd/MM/yyyy',
                      pickerAppearance: 'dayOnly',
                    },
                    width: '50%',
                  },
                  label: 'Date de fin',
                },
              ],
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
                  label: 'Capacité',
                },
              ],
            },
            {
              name: 'enableOnlinePayment',
              type: 'checkbox',
              defaultValue: false,
              label: 'Paiement en ligne',
            },
          ],
        },
        {
          label: 'Référencement',
          fields: [
            {
              name: 'seo',
              type: 'group',
              label: 'SEO',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  admin: { description: 'Titre destiné aux moteurs de recherche.' },
                  label: 'Titre SEO',
                },
                {
                  name: 'description',
                  type: 'textarea',
                  admin: { description: 'Résumé destiné aux résultats des moteurs de recherche.' },
                  label: 'Description SEO',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
