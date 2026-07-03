import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { Media } from '@/payload-types'

/** Recupere un media importe par son nom de fichier (pour les photos editoriales de la home). */
export async function getMediaByFilename(filename: string): Promise<Media | null> {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'media' as never,
    depth: 0,
    limit: 1,
    pagination: false,
    where: { filename: { equals: filename } },
  })
  return (result.docs[0] as Media) || null
}
