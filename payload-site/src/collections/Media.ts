import path from 'path'
import { fileURLToPath } from 'url'

import type { CollectionConfig } from 'payload'

import { optimizeMediaUpload } from '@/hooks/optimize-media-upload'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  admin: {
    defaultColumns: ['filename', 'alt', 'caption', 'updatedAt'],
    group: 'Bibliothèque',
    useAsTitle: 'filename',
  },
  labels: { plural: 'Médias', singular: 'Média' },
  fields: [
    {
      name: 'alt',
      type: 'text',
      admin: { description: 'Décrivez l’image pour les personnes qui ne peuvent pas la voir.' },
      label: 'Texte alternatif',
      required: true,
    },
    {
      name: 'caption',
      type: 'text',
      label: 'Légende',
    },
  ],
  hooks: {
    beforeOperation: [optimizeMediaUpload],
  },
  upload: {
    adminThumbnail: 'sm',
    // crop/focalPoint need sharp interactively (absent on Workers); resizing is
    // pre-generated at import time (sharp runs locally) via imageSizes below.
    crop: false,
    focalPoint: false,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    // R2 ne renvoie aucun Cache-Control : sans lui, chaque visite relit la photo dans R2.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
      return headers
    },
    // Pas d import par URL : évite que le serveur aille chercher des adresses arbitraires.
    pasteURL: false,
    // Used only in dev/local (see payload.config): R2 storage overrides this in production.
    staticDir: path.resolve(dirname, '../../media'),
    // Cap the stored original (DatoCMS assets go up to ~6000px). Keep its
    // optimized format so transparent PNG/WebP files stay transparent.
    resizeOptions: { width: 2400, withoutEnlargement: true },
    // Responsive variants served via srcset (see lib/image.ts).
    imageSizes: [
      { name: 'sm', width: 640 },
      { name: 'md', width: 1024 },
      { name: 'lg', width: 1600 },
    ],
  },
}
