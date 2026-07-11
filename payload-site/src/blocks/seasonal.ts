import {
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'

function isSafeEditorialURL(value: string | null | undefined): true | string {
  if (!value) return true

  if (value.startsWith('/') && !value.startsWith('//')) return true

  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol)
      ? true
      : 'Utilise une URL https:// ou http://, ou un chemin commençant par /.'
  } catch {
    return 'Utilise une URL https:// ou http://, ou un chemin commençant par /.'
  }
}

const seasonalRichText = lexicalEditor({
  features: () => [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
    BoldFeature(),
    ItalicFeature(),
    LinkFeature({ disableAutoLinks: true }),
    UnorderedListFeature(),
    OrderedListFeature(),
    FixedToolbarFeature(),
  ],
})

export const seasonalBlocks: Block[] = [
  {
    slug: 'textSection',
    labels: { plural: 'Textes', singular: 'Texte' },
    fields: [
      {
        name: 'content',
        type: 'richText',
        editor: seasonalRichText,
        label: 'Texte',
        required: true,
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
        required: true,
      },
      {
        name: 'caption',
        type: 'text',
        label: 'Légende',
      },
      {
        name: 'link',
        type: 'text',
        label: 'Lien sur l’image',
        validate: isSafeEditorialURL,
      },
    ],
  },
  {
    slug: 'quote',
    labels: { plural: 'Citations', singular: 'Citation' },
    fields: [
      {
        name: 'quote',
        type: 'textarea',
        label: 'Citation',
        required: true,
      },
      {
        name: 'source',
        type: 'text',
        label: 'Auteur ou source',
      },
    ],
  },
  {
    slug: 'callToAction',
    labels: { plural: 'Boutons', singular: 'Bouton' },
    fields: [
      {
        name: 'label',
        type: 'text',
        label: 'Libellé',
        required: true,
      },
      {
        name: 'url',
        type: 'text',
        label: 'URL',
        required: true,
        validate: isSafeEditorialURL,
      },
      {
        name: 'variant',
        type: 'select',
        defaultValue: 'primary',
        label: 'Variante',
        options: [
          { label: 'Principale', value: 'primary' },
          { label: 'Secondaire', value: 'secondary' },
        ],
        required: true,
      },
    ],
  },
  {
    slug: 'divider',
    labels: { plural: 'Séparateurs', singular: 'Séparateur' },
    fields: [],
  },
]
