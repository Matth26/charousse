import type { Metadata } from 'next'

import { MONTHS, parseStageDate } from '@/lib/dates'
import type { StageSummary } from '@/lib/stages'
import type { Media, SeasonalIssue } from '@/payload-types'

// Origine publique du site : sert aux URL canoniques, au sitemap et aux donnees structurees.
export const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://charousse.fr').replace(/\/$/, '')

export const SITE_TITLE = 'Charousse, maison d’accueil et stages dans le Vercors (Drôme)'

export const SITE_DESCRIPTION =
  'Charousse, maison d’accueil sous la falaise dans la vallée de la Sye (Vercors, Drôme). Stages et séjours : yoga, Qi gong, chant, danse, théâtre, méditation, randonnées.'

export const absoluteURL = (path: string) => new URL(path, `${SITE_URL}/`).toString()

export const DEFAULT_IMAGE = {
  alt: 'La falaise au-dessus de Charousse, aquarelle de Céline Molina',
  height: 630,
  url: '/dessins/og-charousse.jpg',
  width: 1200,
}

type SeoImage = { alt?: string; height?: number; url: string; width?: number }

/**
 * Metadonnees completes d une page. Next remplace l objet openGraph du layout
 * au lieu de le fusionner : on le reconstruit donc en entier a chaque page.
 */
export function pageMeta({
  description = SITE_DESCRIPTION,
  image = DEFAULT_IMAGE,
  modifiedTime,
  path,
  publishedTime,
  title,
  type = 'website',
}: {
  description?: string
  image?: SeoImage
  /** Dates ISO d un article (type 'article'). */
  modifiedTime?: string | null
  publishedTime?: string | null
  /** Chemin canonique de la page ; absent pour les valeurs par defaut du layout. */
  path?: string
  /** Sans le suffixe « | Charousse », ajoute par le layout. Absent : titre par defaut du site. */
  title?: string
  type?: 'article' | 'website'
}): Metadata {
  return {
    alternates: path ? { canonical: path } : undefined,
    description,
    openGraph: {
      description,
      images: [image],
      locale: 'fr_FR',
      ...(modifiedTime ? { modifiedTime } : {}),
      ...(publishedTime ? { publishedTime } : {}),
      siteName: 'Charousse',
      // Sans titre (accueil), og:title reprendrait seulement « Charousse ».
      title: title || SITE_TITLE,
      type,
      url: path,
    },
    // Une cle `title: undefined` effacerait le titre par defaut du layout.
    ...(title ? { title } : {}),
    twitter: { card: 'summary_large_image', description, images: [image.url], title: title || SITE_TITLE },
  }
}

/** Aplatit le richtext Lexical en texte brut. */
export function lexicalToText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const record = node as { text?: unknown; children?: unknown }
  if (typeof record.text === 'string') return record.text
  if (Array.isArray(record.children)) return record.children.map(lexicalToText).join(' ')
  return ''
}

/** Coupe un texte au dernier mot entier avant `max` caracteres. */
export function excerpt(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, clean.lastIndexOf(' ', max - 1)).replace(/[\s,;:.]+$/, '')}…`
}

// Titres et descriptions des pages fixes du menu (le contenu vit dans Payload).
// ponytail: table en dur ; ajouter un groupe `seo` a la collection Pages (comme Stages)
// si l association veut les modifier depuis l admin. Demande une migration D1.
const PAGE_SEO: Record<string, { description: string; title?: string }> = {
  liens: {
    description:
      'Les partenaires et voisins de Charousse dans la vallée : soins, randonnées, éducation à l’environnement.',
  },
  plan: {
    description:
      'Venir à Charousse, 106 chemin du Savelat à Gigors-et-Lozeron (Drôme) : itinéraires en voiture, train, bus et taxi depuis Crest et Valence.',
    title: 'Plan d’accès',
  },
  presentation: {
    description:
      'Charousse est une maison ouverte aux séjours individuels et aux stages tout au long de l’année, sous la falaise, dans la vallée de la Sye (Vercors, Drôme).',
    title: 'Présentation du lieu',
  },
  'tarifs': {
    description:
      'Tarifs de Charousse : séjour de groupe, séjour individuel en chambre d’hôtes, retraite et repas. Conditions de réservation et informations pratiques.',
    title: 'Tarifs des séjours et des stages',
  },
  vallee: {
    description:
      'La vallée de Sye et Gervanne en photos, autour de Charousse, sur les contreforts du Vercors.',
  },
}

type Block = {
  blockType: string
  content?: unknown
  heading?: string | null
  intro?: string | null
  text?: string | null
}

const richText = (content: unknown) => lexicalToText((content as { root?: unknown } | null)?.root)

function blockText(block: Block): string {
  switch (block.blockType) {
    case 'intro':
      return block.text || ''
    case 'textSection':
      return richText(block.content)
    case 'textImage':
      return [block.heading, richText(block.content)].filter(Boolean).join('. ')
    default:
      return block.intro || ''
  }
}

/** Titre et description d une page Payload : table ci-dessus, sinon debut du contenu. */
export function pageSeo(slug: string, title: string, blocks?: Block[] | null) {
  const known = PAGE_SEO[slug]
  const text = (blocks || []).map(blockText).join(' ').trim()

  return {
    // Trop court (une page de photos, une liste de noms) : on garde la description du site.
    description: known?.description || (text.length > 60 ? excerpt(text) : undefined),
    title: known?.title || title,
  }
}

/** « du 1 au 7 août 2027 », avec l annee (contrairement a l affichage du calendrier). */
export function stageDates(startDate?: string | null, endDate?: string | null): string {
  const start = parseStageDate(startDate)
  if (!start) return ''
  const end = parseStageDate(endDate) || start
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear()
  const day = (date: Date, withYear = true) =>
    `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}${withYear ? ` ${date.getUTCFullYear()}` : ''}`

  if (start.getTime() === end.getTime()) return `le ${day(end)}`
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth()
  return `du ${sameMonth ? start.getUTCDate() : day(start, !sameYear)} au ${day(end)}`
}

const PLACEHOLDER_SUMMARY = /^infos? à venir\.?$/i

export function stageSeo(stage: StageSummary) {
  const dates = stageDates(stage.startDate, stage.endDate)
  const summary = stage.summary?.trim() || ''
  const body = lexicalToText((stage.description as { root?: unknown } | null | undefined)?.root)
  // Le resume repete souvent le titre, ou vaut « Infos à venir » : on prend alors la description.
  const text = [summary, body.trim()].find(
    (value) =>
      value && !PLACEHOLDER_SUMMARY.test(value) && value.toLowerCase() !== stage.title.toLowerCase(),
  )

  return {
    description:
      stage.seo?.description?.trim() ||
      excerpt(
        [`À Charousse (Vercors, Drôme)${dates ? ` ${dates}` : ''}.`, text].filter(Boolean).join(' '),
      ),
    title: stage.seo?.title?.trim() || [stage.title, dates].filter(Boolean).join(', '),
  }
}

const ADDRESS = {
  '@type': 'PostalAddress',
  addressCountry: 'FR',
  addressLocality: 'Gigors-et-Lozeron',
  addressRegion: 'Drôme',
  postalCode: '26400',
  streetAddress: '106 chemin du Savelat',
}

export const PLACE_ID = `${SITE_URL}/#lieu`
export const ASSOCIATION_ID = `${SITE_URL}/#association`

// Faits tires de la page Tarifs (« Literie et équipements »).
const amenity = (name: string) => ({ '@type': 'LocationFeatureSpecification', name, value: true })

/** Donnees structurees communes a tout le site : le lieu, l association, le site. */
export function siteJsonLd({ email, sameAs }: { email: string; sameAs: string[] }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@id': PLACE_ID,
        '@type': 'LodgingBusiness',
        address: ADDRESS,
        alternateName: 'Gîte Charousse',
        amenityFeature: [
          amenity('Salles de pratique'),
          amenity('Jardin'),
          amenity('Internet gratuit'),
          amenity('Linge de lit fourni'),
          amenity('Lave-linge et sèche-linge'),
        ],
        description: SITE_DESCRIPTION,
        email,
        // Coordonnees de la Base Adresse Nationale pour le 106 chemin du Savelat.
        geo: { '@type': 'GeoCoordinates', latitude: 44.799782, longitude: 5.100927 },
        image: absoluteURL(DEFAULT_IMAGE.url),
        maximumAttendeeCapacity: 15,
        name: 'Charousse',
        parentOrganization: { '@id': ASSOCIATION_ID },
        sameAs,
        url: SITE_URL,
      },
      {
        '@id': ASSOCIATION_ID,
        '@type': 'NGO',
        address: ADDRESS,
        email,
        foundingDate: '2025',
        name: 'Charousse Terre d’Avenir',
        url: SITE_URL,
      },
      {
        '@id': `${SITE_URL}/#site`,
        '@type': 'WebSite',
        inLanguage: 'fr',
        name: 'Charousse',
        publisher: { '@id': ASSOCIATION_ID },
        url: SITE_URL,
      },
    ],
  }
}

// '2027-06-12' + '17:00' -> '2027-06-12T17:00:00+02:00' : heure de Paris, ete comme hiver.
function eventDate(date?: string | null, time?: string | null) {
  const day = date?.slice(0, 10)
  if (!day || !time) return day
  const offset = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${day}T12:00:00Z`))
    .find((part) => part.type === 'timeZoneName')!
    .value.slice(3)
  return `${day}T${time}:00${offset}`
}

export function stageJsonLd(stage: StageSummary) {
  const { description } = stageSeo(stage)
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    description,
    endDate: eventDate(stage.endDate || stage.startDate, stage.endTime),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    image: absoluteURL(DEFAULT_IMAGE.url),
    // Meme noeud que siteJsonLd (LodgingBusiness) : une reference, pas un second @type.
    location: { '@id': PLACE_ID },
    name: stage.title,
    offers: {
      '@type': 'Offer',
      availability:
        stage.status === 'full' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      ...(typeof stage.price === 'number' ? { price: stage.price, priceCurrency: 'EUR' } : {}),
      url: absoluteURL(`/stages/${stage.slug}`),
    },
    organizer: stage.organizer?.name
      ? {
          '@type': 'Person',
          name: stage.organizer.name,
          ...(stage.organizer.website ? { url: stage.organizer.website } : {}),
        }
      : undefined,
    startDate: eventDate(stage.startDate, stage.startTime),
    url: absoluteURL(`/stages/${stage.slug}`),
  }
}

const isMedia = (value: unknown): value is Media => typeof value === 'object' && value !== null

/** Metadonnees d un numero : sa page permanente est toujours la canonique. */
export function seasonalIssueMeta(issue: SeasonalIssue): Metadata {
  const media = isMedia(issue.heroImage) ? issue.heroImage : null
  const hero = media ? media.sizes?.lg || media.sizes?.md || media : null

  return pageMeta({
    description: issue.excerpt,
    image: hero?.url
      ? {
          alt: media?.alt || issue.title,
          height: hero.height || undefined,
          url: hero.url,
          width: hero.width || undefined,
        }
      : undefined,
    modifiedTime: issue.updatedAt,
    path: `/rubrique/${issue.slug}`,
    publishedTime: issue.publicationDate,
    title: issue.title,
    type: 'article',
  })
}

/** Un numero de « Au fil des saisons » : article de blog publie par l association. */
export function seasonalIssueJsonLd(issue: SeasonalIssue) {
  const imageUrl = isMedia(issue.heroImage)
    ? issue.heroImage.sizes?.lg?.url || issue.heroImage.url
    : null
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    author: { '@id': ASSOCIATION_ID },
    dateModified: issue.updatedAt,
    datePublished: issue.publicationDate || issue.createdAt,
    description: issue.excerpt,
    headline: issue.title,
    image: absoluteURL(imageUrl || DEFAULT_IMAGE.url),
    inLanguage: 'fr',
    mainEntityOfPage: absoluteURL(`/rubrique/${issue.slug}`),
    publisher: { '@id': ASSOCIATION_ID },
    url: absoluteURL(`/rubrique/${issue.slug}`),
  }
}

/** Serialise pour une balise <script type="application/ld+json"> sans pouvoir la refermer. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
