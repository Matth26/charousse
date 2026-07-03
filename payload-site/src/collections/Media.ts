import path from 'path'
import { fileURLToPath } from 'url'

import type { CollectionConfig } from 'payload'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: 'alt',
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'caption',
      type: 'text',
    },
  ],
  upload: {
    // crop/focalPoint need sharp interactively (absent on Workers); resizing is
    // pre-generated at import time (sharp runs locally) via imageSizes below.
    crop: false,
    focalPoint: false,
    skipSafeFetch: true,
    // Used only in dev/local (see payload.config): R2 storage overrides this in production.
    staticDir: path.resolve(dirname, '../../media'),
    // Cap the stored original (DatoCMS assets go up to ~6000px).
    resizeOptions: { width: 2400, withoutEnlargement: true },
    formatOptions: { format: 'jpeg', options: { quality: 82, mozjpeg: true } },
    // Responsive variants served via srcset (see lib/image.ts).
    imageSizes: [
      { name: 'sm', width: 640, formatOptions: { format: 'jpeg', options: { quality: 78, mozjpeg: true } } },
      { name: 'md', width: 1024, formatOptions: { format: 'jpeg', options: { quality: 78, mozjpeg: true } } },
      { name: 'lg', width: 1600, formatOptions: { format: 'jpeg', options: { quality: 80, mozjpeg: true } } },
    ],
  },
}
