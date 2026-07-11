import type { CollectionConfig } from 'payload'

import { pageBlocks } from '@/blocks/pages'

export const Pages: CollectionConfig = {
  slug: 'pages',
  access: {
    read: () => true,
  },
  admin: {
    defaultColumns: ['title', 'slug'],
    group: 'Contenu',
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
        description: 'Utilise dans l URL publique: /presentation, /tarifs...',
      },
      index: true,
      label: 'Slug',
      required: true,
      unique: true,
    },
    {
      name: 'blocks',
      type: 'blocks',
      label: 'Contenu',
      blocks: pageBlocks,
    },
  ],
}
