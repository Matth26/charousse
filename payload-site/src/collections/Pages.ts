import type { CollectionConfig } from 'payload'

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
      blocks: [
        {
          slug: 'textSection',
          labels: { plural: 'Textes', singular: 'Texte' },
          fields: [
            {
              name: 'content',
              type: 'richText',
              label: 'Texte',
            },
          ],
        },
        {
          slug: 'image',
          labels: { plural: 'Images', singular: 'Image' },
          fields: [
            {
              name: 'image',
              type: 'upload',
              label: 'Image',
              relationTo: 'media',
            },
          ],
        },
        {
          slug: 'slideshow',
          labels: { plural: 'Diaporamas', singular: 'Diaporama' },
          fields: [
            {
              name: 'images',
              type: 'upload',
              hasMany: true,
              label: 'Images',
              relationTo: 'media',
            },
          ],
        },
      ],
    },
  ],
}
