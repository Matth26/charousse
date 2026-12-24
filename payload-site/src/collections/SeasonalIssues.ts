import type { CollectionConfig } from 'payload'

import { seasonalBlocks } from '@/blocks/seasonal'
import { isValidSlug, slugify } from '@/lib/slug'

import { authenticated } from './access'

const technicalField = {
  admin: { readOnly: true },
  access: {
    create: () => false,
    // Identifiants Brevo, erreurs et jeton de verrou : jamais exposés à l API publique.
    read: ({ req }: { req: { user?: unknown } }) => Boolean(req.user),
    update: () => false,
  },
} as const

export const SeasonalIssues: CollectionConfig = {
  slug: 'seasonal-issues',
  labels: {
    plural: 'Rubriques saisonnières',
    singular: 'Rubrique saisonnière',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: ({ req }) => {
      if (req.user) return true
      return { _status: { equals: 'published' } }
    },
    update: authenticated,
  },
  admin: {
    defaultColumns: ['title', 'season', 'year', '_status', 'brevoSyncState', 'updatedAt'],
    group: 'Contenu',
    useAsTitle: 'title',
    components: {
      edit: {
        beforeDocumentControls: ['@/components/admin/SeasonalIssueActions#SeasonalIssueActions'],
      },
    },
  },
  defaultSort: '-publicationDate,-createdAt',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contenu',
          fields: [
            {
              name: 'title',
              type: 'text',
              label: 'Titre',
              required: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'season',
                  type: 'select',
                  admin: { width: '33%' },
                  label: 'Saison',
                  options: [
                    { label: 'Printemps', value: 'printemps' },
                    { label: 'Été', value: 'ete' },
                    { label: 'Automne', value: 'automne' },
                    { label: 'Hiver', value: 'hiver' },
                  ],
                  required: true,
                },
                {
                  name: 'year',
                  type: 'number',
                  admin: { width: '33%' },
                  label: 'Année',
                  max: 2100,
                  min: 2000,
                  required: true,
                },
                {
                  name: 'publicationDate',
                  type: 'date',
                  admin: {
                    date: { pickerAppearance: 'dayOnly' },
                    width: '34%',
                  },
                  label: 'Date éditoriale',
                  validate: (value, { data }) => {
                    if ((data as { _status?: string } | undefined)?._status === 'published' && !value) {
                      return 'La date éditoriale est requise pour publier.'
                    }
                    return true
                  },
                },
              ],
            },
            {
              name: 'slug',
              type: 'text',
              admin: {
                description:
                  'URL permanente : /rubrique/votre-slug. Le slug est figé après publication pour préserver les liens partagés.',
              },
              index: true,
              label: 'Slug',
              required: true,
              unique: true,
              validate: (value: string | null | undefined) =>
                value && isValidSlug(value)
                  ? true
                  : 'Utilisez uniquement des minuscules, chiffres et tirets.',
            },
            {
              name: 'excerpt',
              type: 'textarea',
              label: 'Chapô',
              required: true,
            },
            {
              name: 'heroImage',
              type: 'upload',
              admin: {
                description: 'Facultative. Utilisée comme couverture sur le site, dans les archives et pour le partage.',
              },
              label: 'Image principale (facultative)',
              relationTo: 'media',
            },
            {
              name: 'heroImagePosition',
              type: 'select',
              label: 'Position de l’image principale',
              options: [
                { label: 'Centrée', value: 'center' },
                { label: 'Haut', value: 'top' },
                { label: 'Bas', value: 'bottom' },
              ],
            },
            {
              name: 'blocks',
              type: 'blocks',
              blocks: seasonalBlocks,
              label: 'Sections',
            },
          ],
        },
        {
          label: 'Email',
          fields: [
            {
              name: 'emailSubject',
              type: 'text',
              label: 'Objet',
            },
            {
              name: 'emailPreviewText',
              type: 'text',
              admin: { description: 'Préheader conseillé : 40 à 120 caractères.' },
              label: 'Préheader',
              maxLength: 120,
            },
            {
              name: 'emailIntro',
              type: 'textarea',
              admin: { description: 'Laissez vide pour réutiliser le chapô.' },
              label: 'Introduction spécifique',
            },
            {
              name: 'emailWebLinkLabel',
              type: 'text',
              defaultValue: 'Lire cette rubrique sur le site',
              label: 'Libellé du lien vers le site',
            },
          ],
        },
        {
          label: 'Brevo',
          fields: [
            {
              name: 'brevoCampaignId',
              type: 'number',
              label: 'Identifiant de campagne',
              ...technicalField,
            },
            {
              name: 'brevoCampaignStatus',
              type: 'text',
              label: 'Dernier statut Brevo connu',
              ...technicalField,
            },
            {
              name: 'brevoSyncState',
              type: 'select',
              defaultValue: 'never',
              label: 'État de synchronisation',
              options: [
                { label: 'Jamais synchronisée', value: 'never' },
                { label: 'Synchronisation en cours', value: 'syncing' },
                { label: 'Synchronisée', value: 'synced' },
                { label: 'À synchroniser', value: 'stale' },
                { label: 'Erreur', value: 'error' },
              ],
              ...technicalField,
            },
            {
              name: 'brevoSyncedAt',
              type: 'date',
              label: 'Dernière synchronisation réussie',
              ...technicalField,
            },
            {
              name: 'brevoContentHash',
              type: 'text',
              admin: { hidden: true, readOnly: true },
              access: technicalField.access,
            },
            {
              name: 'brevoLastError',
              type: 'textarea',
              label: 'Dernière erreur',
              ...technicalField,
            },
            {
              name: 'brevoSyncLockAt',
              type: 'date',
              admin: { hidden: true, readOnly: true },
              access: technicalField.access,
            },
            {
              name: 'brevoSyncLockToken',
              type: 'text',
              admin: { hidden: true, readOnly: true },
              access: technicalField.access,
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (
          originalDoc?._status === 'published' &&
          data?.slug &&
          data.slug !== originalDoc.slug
        ) {
          throw new Error('Le slug ne peut plus être modifié après publication afin de préserver les liens existants.')
        }
        return data
      },
    ],
    beforeValidate: [
      ({ data }) => {
        if (data?.title && !data.slug) data.slug = slugify(data.title)
        if (data?.title && !data.emailSubject) data.emailSubject = data.title
        return data
      },
    ],
  },
  versions: {
    drafts: {
      autosave: { interval: 1500 },
      validate: false,
    },
    maxPerDoc: 50,
  },
}
