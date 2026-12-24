/**
 * Importe les six images déposées dans ../img et les attache au brouillon
 * « Rubrique saisonnière estivale » sans remplacer le texte éditorial.
 *
 * Usage :
 *   pnpm payload run scripts/attach-seasonal-summer-2026-images.ts
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'

import config from '@payload-config'
import type { SeasonalIssue } from '@/payload-types'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const imageDirectory = path.resolve(dirname, '../../img')
const currentSlug = 'rubrique-saisonniere-estivale-2026'
const previousSlug = 'rubrique-saisonniere-estivale-2020'

const images = {
  flower: {
    alt: 'Ciste rose en fleur à Charousse',
    filename: 'CleanShot 2026-06-16 at 19.35.322x.png',
  },
  basin: {
    alt: 'Ancien bassin en pierre dans la cour de Charousse',
    filename: 'CleanShot 2026-06-16 at 19.36.032x.png',
  },
  hero: {
    alt: 'Vue sur les falaises et la végétation depuis Charousse',
    filename: 'CleanShot 2026-06-16 at 19.37.172x.png',
  },
  harvest: {
    alt: 'Panier de fraises, petits fruits et œufs récoltés à Charousse',
    filename: 'CleanShot 2026-06-16 at 19.37.412x.png',
  },
  hen: {
    alt: 'Poule et poussins dans les herbes à Charousse',
    filename: 'CleanShot 2026-06-16 at 19.39.312x.png',
  },
  poster: {
    alt: 'Affiche Corps en voix — Fais ton show, du 3 au 8 août 2026',
    filename: 'CleanShot 2026-06-17 at 09.57.24@2x.png',
  },
} as const

type ImageName = keyof typeof images
type SeasonalBlock = NonNullable<SeasonalIssue['blocks']>[number]

async function run() {
  const payload = await getPayload({ config })
  const mediaIDs = {} as Record<ImageName, number>

  for (const [name, image] of Object.entries(images) as [ImageName, (typeof images)[ImageName]][]) {
    const existing = await payload.find({
      collection: 'media',
      limit: 1,
      where: { alt: { equals: image.alt } },
    })
    const media =
      existing.docs[0] ||
      (await payload.create({
        collection: 'media',
        data: { alt: image.alt },
        filePath: path.join(imageDirectory, image.filename),
      }))
    mediaIDs[name] = media.id
  }

  const result = await payload.find({
    collection: 'seasonal-issues',
    depth: 0,
    draft: true,
    limit: 1,
    where: {
      or: [{ slug: { equals: currentSlug } }, { slug: { equals: previousSlug } }],
    },
  })
  const issue = result.docs[0]
  if (!issue) throw new Error('Le brouillon de la rubrique estivale est introuvable.')

  const importedIDs = new Set(Object.values(mediaIDs))
  const contentBlocks = (issue.blocks || []).filter(
    (block) => !(block.blockType === 'image' && typeof block.image === 'number' && importedIDs.has(block.image)),
  )
  const imageAfterTextSection: Partial<Record<number, ImageName>> = {
    0: 'flower',
    1: 'basin',
    2: 'harvest',
    3: 'hen',
    4: 'poster',
  }
  const blocks: SeasonalBlock[] = []
  let textSectionIndex = 0

  for (const block of contentBlocks) {
    blocks.push(block)
    if (block.blockType !== 'textSection') continue
    const imageName = imageAfterTextSection[textSectionIndex]
    if (imageName) {
      blocks.push({
        blockType: 'image',
        image: mediaIDs[imageName],
      })
    }
    textSectionIndex += 1
  }

  await payload.update({
    collection: 'seasonal-issues',
    data: {
      blocks,
      heroImage: mediaIDs.hero,
      heroImagePosition: 'center',
      publicationDate: '2026-06-01T00:00:00.000Z',
      season: 'ete',
      slug: currentSlug,
      year: 2026,
    },
    draft: true,
    id: issue.id,
  })

  payload.logger.info(
    `Six images importées et attachées à la rubrique Été 2026 (ID ${issue.id}), sans modifier les textes.`,
  )
}

await run()
