/**
 * Import du contenu DatoCMS vers Payload.
 *
 * Usage :
 *   pnpm payload run scripts/import-dato.ts                      (stages + organisateurs)
 *   DATO_IMPORT_FULL=1 pnpm payload run scripts/import-dato.ts   (tout, ecrase pages et medias)
 *
 * Le token DatoCMS est lu depuis DATO_API_TOKEN (env) ou, a defaut,
 * depuis le fichier .env a la racine du depot (../.env).
 *
 * Le script est idempotent : il peut etre relance sans creer de doublons
 * (upsert par slug / nom, medias dedupliques par nom de fichier).
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import { getPayload } from 'payload'
import { editorConfigFactory, convertMarkdownToLexical } from '@payloadcms/richtext-lexical'

import config from '@payload-config'
import { autolink } from '@/lib/autolink'
import { getDefaultAccessGuide } from '@/lib/default-access-guide'
import { getDefaultTariffsPage } from '@/lib/default-tariffs-page'
import type { Page, SiteSetting } from '@/payload-types'

type PageBlock = NonNullable<Page['blocks']>[number]
type SocialProfile = NonNullable<SiteSetting['socialProfiles']>[number]

// --- Token DatoCMS -----------------------------------------------------------

function readDatoToken(): string {
  if (process.env.DATO_API_TOKEN) return process.env.DATO_API_TOKEN
  const rootEnv = path.resolve(process.cwd(), '..', '.env')
  if (fs.existsSync(rootEnv)) {
    const match = fs.readFileSync(rootEnv, 'utf8').match(/^DATO_API_TOKEN=(.*)$/m)
    if (match) return match[1].trim()
  }
  throw new Error('DATO_API_TOKEN introuvable (env ou ../.env).')
}

const DATO_TOKEN = readDatoToken()
const DATO_ENDPOINT = 'https://graphql.datocms.com/'

async function dato<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(DATO_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${DATO_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  })
  const json = (await res.json()) as { data?: T; errors?: unknown }
  if (json.errors) {
    throw new Error(`Erreur GraphQL DatoCMS: ${JSON.stringify(json.errors)}`)
  }
  return json.data as T
}

// --- Types DatoCMS -----------------------------------------------------------

type DatoFile = { url: string; alt?: string | null; title?: string | null }
type DatoInfo = {
  nom?: string | null
  email?: string | null
  tel?: string | null
  site?: string | null
}
type DatoStage = {
  id: string
  intitule?: string | null
  debut?: string | null
  fin?: string | null
  description?: string | null
  orga: DatoInfo[]
}
type DatoBlock =
  | { __typename: 'TextSectionRecord'; id: string; paragraphe?: string | null }
  | { __typename: 'ImageRecord'; id: string; image?: DatoFile | null }
  | { __typename: 'SlideshowRecord'; id: string; images: DatoFile[] }
type DatoPage = { id: string; pageName?: string | null; pageContent: DatoBlock[] }

// --- Utilitaires -------------------------------------------------------------

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
}

/** Slugs stables pour les pages connues, calcules sinon. */
const PAGE_SLUGS: Record<string, string> = {
  Accueil: 'accueil',
  Présentation: 'presentation',
  Tarifs: 'tarifs',
  'Vallée de Sye et Gervanne': 'vallee',
  "Plan d'accès": 'plan',
  Liens: 'liens',
  'Rubrique Saisonnière': 'rubrique',
}

function filenameFromUrl(url: string): string {
  const clean = url.split('?')[0]
  return decodeURIComponent(clean.substring(clean.lastIndexOf('/') + 1))
}

/** Alt lisible : alt/titre Dato, sinon nom de fichier nettoye. */
function altFor(file: DatoFile): string {
  const explicit = (file.alt || file.title || '').trim()
  if (explicit) return explicit
  const name = filenameFromUrl(file.url)
    .replace(/^\d+-/, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim()
  return name ? `Charousse — ${name}` : 'Charousse'
}

function cleanEmail(value?: string | null): string | undefined {
  // Extrait la premiere adresse valide (certains champs Dato en contiennent deux : "a@x.fr ou b@y.fr").
  const match = (value || '').match(/[^\s@,;/]+@[^\s@,;/]+\.[^\s@,;/]+/)
  return match ? match[0] : undefined
}

function firstLine(text: string): string {
  const line = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0)
  return (line || '').replace(/[*_#>`]/g, '').trim()
}

// --- Import ------------------------------------------------------------------

async function run() {
  const payload = await getPayload({ config })
  const editorConfig = await editorConfigFactory.default({ config: payload.config })

  const toLexical = (markdown?: string | null) => {
    const value = (markdown || '').trim()
    if (!value) return undefined
    return autolink(convertMarkdownToLexical({ editorConfig, markdown: value }))
  }

  const warnings: string[] = []
  const counts = { organizers: 0, stages: 0, pages: 0, media: 0 }

  // Par defaut, seuls les stages et organisateurs sont resynchronises : les pages,
  // medias et reglages sont desormais edites dans Payload. DATO_IMPORT_FULL=1
  // refait l import complet (ecrase les pages et supprime tous les medias).
  const full = process.env.DATO_IMPORT_FULL === '1'

  // Table rase : chaque import repart d un etat propre et deterministe.
  // Suppression document par document (D1 limite le nombre de parametres SQL,
  // donc pas de delete en masse). Ordre : ce qui reference d abord.
  const wiped = full ? (['pages', 'stages', 'organizers', 'media'] as const) : (['stages'] as const)
  for (const collection of wiped) {
    const { docs } = await payload.find({ collection, depth: 0, pagination: false })
    for (const doc of docs) {
      await payload.delete({ collection, id: doc.id })
    }
  }

  // Cache media : nom de fichier Dato -> id Payload
  const mediaByFilename = new Map<string, number>()
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dato-media-'))

  async function ensureMedia(file: DatoFile | null | undefined): Promise<number | null> {
    if (!file?.url) return null
    const filename = filenameFromUrl(file.url)

    // HEIC : non affichable dans le navigateur et non traite par sharp.
    if (/\.heic$/i.test(filename)) {
      warnings.push(`Media HEIC ignore (non affichable): ${filename}`)
      return null
    }

    if (mediaByFilename.has(filename)) return mediaByFilename.get(filename)!

    const existing = await payload.find({
      collection: 'media',
      where: { filename: { equals: filename } },
      limit: 1,
      pagination: false,
    })
    if (existing.docs[0]) {
      const id = existing.docs[0].id as number
      mediaByFilename.set(filename, id)
      return id
    }

    // Telechargement puis upload dans Payload (R2 en local via wrangler).
    const res = await fetch(file.url)
    if (!res.ok) {
      warnings.push(`Media non telecharge (${res.status}): ${file.url}`)
      return null
    }
    const buffer = Buffer.from(await res.arrayBuffer())
    const filePath = path.join(tmpDir, filename)
    fs.writeFileSync(filePath, buffer)

    const created = await payload.create({
      collection: 'media',
      data: { alt: altFor(file) },
      filePath,
    })
    fs.unlinkSync(filePath)

    const id = created.id as number
    mediaByFilename.set(filename, id)
    counts.media += 1
    return id
  }

  // --- 1. Stages (paginés) + organisateurs (embarqués) ---
  const stages: DatoStage[] = []
  for (let skip = 0; ; skip += 100) {
    const data = await dato<{ allStages: DatoStage[] }>(
      `query($skip: IntType) {
        allStages(first: 100, skip: $skip, orderBy: debut_ASC) {
          id intitule debut fin description
          orga { nom email tel site }
        }
      }`,
      { skip },
    )
    stages.push(...data.allStages)
    if (data.allStages.length < 100) break
  }

  // Organisateurs dedupliques par nom
  const organizerIdByName = new Map<string, number>()
  async function ensureOrganizer(info?: DatoInfo): Promise<number | null> {
    const name = (info?.nom || '').trim()
    if (!name) return null
    if (organizerIdByName.has(name)) return organizerIdByName.get(name)!

    const rawEmail = info?.email?.trim()
    const email = cleanEmail(rawEmail)
    if (rawEmail && !email)
      warnings.push(`Email organisateur ignore (invalide): "${rawEmail}" (${name})`)
    const data = {
      name,
      email,
      phone: info?.tel?.trim() || undefined,
      website: info?.site?.trim() || undefined,
    }
    const existing = await payload.find({
      collection: 'organizers',
      where: { name: { equals: name } },
      limit: 1,
      pagination: false,
    })
    const doc = existing.docs[0]
      ? await payload.update({ collection: 'organizers', id: existing.docs[0].id, data })
      : await payload.create({ collection: 'organizers', data })

    if (!existing.docs[0]) counts.organizers += 1
    organizerIdByName.set(name, doc.id as number)
    return doc.id as number
  }

  const usedSlugs = new Set<string>()
  for (const stage of stages) {
    const title = (stage.intitule || 'Stage').trim()
    const start = stage.debut || undefined
    const base = `${slugify(title)}${start ? `-${start}` : ''}` || 'stage'
    // Collision (meme titre + meme date) : suffixe stable a partir de l id Dato.
    const slug = usedSlugs.has(base) ? `${base}-${stage.id}` : base
    usedSlugs.add(slug)

    const organizer = await ensureOrganizer(stage.orga?.[0])
    const description = toLexical(stage.description)
    const summary = firstLine(stage.description || '') || undefined

    const data = {
      title,
      slug,
      summary,
      description,
      startDate: start ? new Date(start).toISOString() : undefined,
      endDate: stage.fin ? new Date(stage.fin).toISOString() : undefined,
      organizer,
      status: 'published' as const,
      kind: organizer
        ? ('stage' as const)
        : /disponible/i.test(title)
          ? ('available' as const)
          : /^trêve/i.test(title)
            ? ('closed' as const)
            : ('stage' as const),
      // Les heures par defaut (17h-16h) n ont de sens que sur plusieurs jours.
      ...(!stage.fin || stage.fin.slice(0, 10) === start?.slice(0, 10)
        ? { endTime: null, startTime: null }
        : {}),
    }

    const existing = await payload.find({
      collection: 'stages',
      where: { slug: { equals: slug } },
      limit: 1,
      pagination: false,
    })
    if (existing.docs[0]) {
      await payload.update({ collection: 'stages', id: existing.docs[0].id, data })
    } else {
      await payload.create({ collection: 'stages', data })
      counts.stages += 1
    }
  }

  if (!full) return finish()

  // --- 2. Pages + blocs + medias ---
  const pagesData = await dato<{ allPages: DatoPage[] }>(
    `query {
      allPages(first: 100) {
        id pageName
        pageContent {
          __typename
          ... on TextSectionRecord { id paragraphe }
          ... on ImageRecord { id image { url alt title } }
          ... on SlideshowRecord { id images { url alt title } }
        }
      }
    }`,
  )

  for (const page of pagesData.allPages) {
    const name = (page.pageName || 'Page').trim()
    const slug = PAGE_SLUGS[name] || slugify(name)

    const blocks: PageBlock[] = []
    for (const block of page.pageContent) {
      if (block.__typename === 'TextSectionRecord') {
        const content = toLexical(block.paragraphe)
        if (content) blocks.push({ blockType: 'textSection', content } as PageBlock)
      } else if (block.__typename === 'ImageRecord') {
        const image = await ensureMedia(block.image)
        if (image) blocks.push({ blockType: 'image', image } as PageBlock)
      } else if (block.__typename === 'SlideshowRecord') {
        const images: number[] = []
        for (const img of block.images || []) {
          const id = await ensureMedia(img)
          if (id) images.push(id)
        }
        if (images.length) blocks.push({ blockType: 'slideshow', images } as PageBlock)
      }
    }

    const data = {
      title: name,
      slug,
      blocks: slug === 'plan' ? [getDefaultAccessGuide()] : blocks,
    }
    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      pagination: false,
    })
    if (existing.docs[0]) {
      await payload.update({ collection: 'pages', id: existing.docs[0].id, data })
    } else {
      await payload.create({ collection: 'pages', data })
      counts.pages += 1
    }
  }

  // Cette proposition tarifaire est native à Payload et reste modifiable dans l admin.
  // On la réinitialise uniquement pendant un import Dato explicite, qui remplace déjà les pages.
  const tariffsPage = getDefaultTariffsPage()
  const existingTariffsPage = await payload.find({
    collection: 'pages',
    where: { slug: { equals: tariffsPage.slug } },
    limit: 1,
    pagination: false,
  })
  if (existingTariffsPage.docs[0]) {
    await payload.update({
      collection: 'pages',
      id: existingTariffsPage.docs[0].id,
      data: tariffsPage,
    })
  } else {
    await payload.create({ collection: 'pages', data: tariffsPage })
    counts.pages += 1
  }

  // --- 3. Reglages du site (background, reseaux, home, site) ---
  const settings = await dato<{
    allSocialProfiles: { profileType?: string | null; url?: string | null }[]
    allBackgrounds: { source?: DatoFile | null }[]
    home: { copyright?: string | null; contactEmail?: string | null } | null
    _site: { globalSeo?: { siteName?: string | null } | null }
  }>(
    `query {
      allSocialProfiles(orderBy: position_ASC) { profileType url }
      allBackgrounds { source { url alt title } }
      home { copyright contactEmail }
      _site { globalSeo { siteName } }
    }`,
  )

  const heroImage = await ensureMedia(settings.allBackgrounds?.[0]?.source)
  const socialProfiles: SocialProfile[] = (settings.allSocialProfiles || [])
    .filter((p) => p.url)
    .map((p) => ({
      profileType: (p.profileType || undefined) as SocialProfile['profileType'],
      url: p.url as string,
    }))

  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      siteName: settings._site?.globalSeo?.siteName || undefined,
      copyright: settings.home?.copyright || undefined,
      contactEmail: cleanEmail(settings.home?.contactEmail),
      heroImage,
      socialProfiles,
    },
  })

  finish()

  function finish() {
    fs.rmSync(tmpDir, { recursive: true, force: true })

    const summary = `Import DatoCMS termine — organisateurs: ${counts.organizers}, stages: ${counts.stages}, pages: ${counts.pages}, medias: ${counts.media}.${
      warnings.length ? `\nAvertissements (${warnings.length}):\n- ${warnings.join('\n- ')}` : ''
    }`
    payload.logger.info(summary)
    // Ecriture synchrone : process.exit(0) tronque parfois stdout bufferise.
    fs.writeFileSync(path.join(os.tmpdir(), 'import-dato-summary.txt'), `${summary}\n`)
  }
}

await run()
process.exit(0)
