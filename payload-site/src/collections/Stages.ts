import type { CollectionConfig } from 'payload'
import { select } from 'payload/shared'

import { formatTime } from '@/lib/dates'

// Heure de Paris, au quart d heure, de 6h a 23h45.
const timeOptions = Array.from({ length: 72 }, (_, index) => {
  const value = `${String(6 + Math.floor(index / 4)).padStart(2, '0')}:${String((index % 4) * 15).padStart(2, '0')}`
  return { label: formatTime(value), value }
})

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
      name: 'kind',
      type: 'select',
      admin: {
        description: 'Change l’apparence dans le calendrier.',
        position: 'sidebar',
      },
      defaultValue: 'stage',
      label: 'Type',
      options: [
        { label: 'Stage', value: 'stage' },
        { label: 'Créneau libre', value: 'available' },
        { label: 'Maison fermée', value: 'closed' },
      ],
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
                  name: 'startTime',
                  type: 'select',
                  admin: { description: 'Le premier jour.', width: '50%' },
                  defaultValue: '17:00',
                  label: 'Heure de début',
                  options: timeOptions,
                },
                {
                  name: 'endTime',
                  type: 'select',
                  admin: { description: 'Le dernier jour.', width: '50%' },
                  defaultValue: '16:00',
                  label: 'Heure de fin',
                  options: timeOptions,
                  validate: (
                    value: Parameters<typeof select>[0],
                    args: Parameters<typeof select>[1],
                  ) => {
                    const valid = select(value, args)
                    if (valid !== true) return valid
                    const { endDate, startDate, startTime } = args.siblingData as {
                      endDate?: string | null
                      startDate?: string | null
                      startTime?: string | null
                    }
                    const sameDay = !endDate || endDate.slice(0, 10) === startDate?.slice(0, 10)
                    return !value || !startTime || !sameDay || value > startTime
                      ? true
                      : 'Sur une seule journée, l’heure de fin doit suivre l’heure de début.'
                  },
                },
              ],
            },
            {
              name: 'price',
              type: 'number',
              admin: {
                description: 'Montant en euros, si connu.',
                width: '50%',
              },
              label: 'Prix',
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
