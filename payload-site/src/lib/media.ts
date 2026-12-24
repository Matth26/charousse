import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { Media } from '@/payload-types'

/** Recupere des medias importes par nom de fichier, en une requete (photos editoriales). */
export async function getMediaByFilenames(filenames: string[]): Promise<Record<string, Media | null>> {
  const map: Record<string, Media | null> = Object.fromEntries(
    filenames.map((name): [string, null] => [name, null]),
  )
  if (!filenames.length) return map

  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'media' as never,
    depth: 0,
    limit: filenames.length,
    pagination: false,
    where: { filename: { in: filenames } },
  })
  for (const doc of result.docs as Media[]) if (doc.filename) map[doc.filename] = doc
  return map
}

export async function getMediaByFilename(filename: string): Promise<Media | null> {
  return (await getMediaByFilenames([filename]))[filename]
}
