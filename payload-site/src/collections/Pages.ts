import type { CollectionConfig, TextField, Validate } from 'payload'
import { text } from 'payload/shared'

import { pageBlocks } from '@/blocks/pages'
import { slugify } from '@/lib/slug'

const previewURL = (data: Record<string, unknown>) =>
  data.slug ? `/${encodeURIComponent(String(data.slug))}` : null

export const Pages: CollectionConfig = {
  slug: 'pages',
  access: {
    read: () => true,
  },
  admin: {
    defaultColumns: ['title', 'slug'],
    group: 'Contenu',
    livePreview: { url: ({ data }) => previewURL(data) },
    preview: previewURL,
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
        description: 'Adresse publique : /presentation, /tarifs-2… Générée depuis le titre si vide.',
        position: 'sidebar',
      },
      hooks: {
        beforeValidate: [
          ({ value, data, originalDoc }) => {
            if (value != null && (typeof value !== 'string' || value.trim())) return value
            const title = data?.title ?? originalDoc?.title
            return originalDoc?.slug || (typeof title === 'string' ? slugify(title) : value)
          },
        ],
      },
      index: true,
      label: 'Slug',
      required: true,
      unique: true,
      // Le formulaire valide avant d’exécuter le hook beforeValidate.
      validate: ((value, options) =>
        text(
          value || (typeof options.data?.title === 'string' ? slugify(options.data.title) : ''),
          options,
        )) satisfies Validate<string, { title?: unknown }, unknown, TextField>,
    },
    {
      name: 'blocks',
      type: 'blocks',
      label: 'Contenu',
      blocks: pageBlocks,
    },
  ],
}
