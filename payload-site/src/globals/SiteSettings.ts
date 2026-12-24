import type { GlobalConfig } from 'payload'

import { validateSafeWebURL } from '@/lib/url'

const socialTypeOptions = [
  { label: 'Instagram', value: 'Instagram' },
  { label: 'Facebook', value: 'Facebook' },
  { label: 'Twitter', value: 'Twitter' },
  { label: 'YouTube', value: 'YouTube' },
  { label: 'LinkedIn', value: 'LinkedIn' },
]

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  access: {
    read: () => true,
  },
  admin: {
    group: 'Contenu',
  },
  label: 'Réglages du site',
  fields: [
    {
      name: 'siteName',
      type: 'text',
      label: 'Nom du site',
    },
    {
      name: 'copyright',
      type: 'text',
      label: 'Copyright (pied de page)',
    },
    {
      name: 'contactEmail',
      type: 'email',
      label: 'Email de contact',
    },
    {
      name: 'heroImage',
      type: 'upload',
      admin: {
        description: 'Image de fond principale (ancien Background DatoCMS).',
      },
      label: 'Image de fond',
      relationTo: 'media',
    },
    {
      name: 'socialProfiles',
      type: 'array',
      label: 'Réseaux sociaux',
      labels: { plural: 'Profils', singular: 'Profil' },
      fields: [
        {
          name: 'profileType',
          type: 'select',
          label: 'Réseau',
          options: socialTypeOptions,
        },
        {
          name: 'url',
          type: 'text',
          label: 'Lien',
          validate: validateSafeWebURL,
        },
      ],
    },
  ],
}
