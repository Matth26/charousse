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

import { isSafeMailto } from '@/lib/email-url'

function isSafeEditorialURL(value: string | null | undefined): true | string {
  const trimmed = value?.trim()
  if (!trimmed) return true

  const message = 'Utilisez une URL https:// ou http://, une adresse mailto:, ou un chemin commençant par /.'
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return message
  if (trimmed.startsWith('/')) return true
  if (/^mailto:/i.test(trimmed)) return isSafeMailto(trimmed) ? true : message

  try {
    const url = new URL(trimmed)
    return ['http:', 'https:'].includes(url.protocol) ? true : message
  } catch {
    return message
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
