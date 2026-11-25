import { formatStageHours } from '@/lib/dates'
import { getPageBySlug } from '@/lib/pages'
import { absoluteURL, lexicalToText, SITE_DESCRIPTION, stageDates } from '@/lib/seo'
import { listPublishedSeasonalIssues } from '@/lib/seasonal-issues'
import { getSiteSettings } from '@/lib/settings'
import { getPublicStages } from '@/lib/stages'
import type { Page } from '@/payload-types'

export const dynamic = 'force-dynamic'

const link = (label: string, path: string, note?: string) =>
  `- [${label}](${absoluteURL(path)})${note ? ` : ${note}` : ''}`

const oneLine = (value?: string | null) => (value || '').replace(/\s+/g, ' ').trim()

// Les tarifs et infos pratiques viennent de la page Payload : ce fichier ne peut pas se perimer.
function tariffs(blocks: Page['blocks']): string[] {
  return (blocks || []).flatMap((block) => {
    if (block.blockType === 'intro') return [oneLine(block.text), '']
    if (block.blockType === 'textSection') {
      const text = oneLine(lexicalToText(block.content?.root))
      return text ? [text, ''] : []
    }
    if (block.blockType === 'pricingGrid') {
      return (block.cards || []).flatMap((card) => [
        `### ${card.title}`,
        ...[
          [card.price, card.unit].filter(Boolean).join(' '),
          [card.secondaryPrice, card.secondaryLabel].filter(Boolean).join(' '),
          oneLine(card.description),
        ]
          .filter(Boolean)
          .map((line) => `- ${line}`),
        ...(card.items || []).map((item) =>
          `- ${[item.label, item.price].filter(Boolean).join(' : ')}${item.detail ? ` (${oneLine(item.detail)})` : ''}`,
        ),
        '',
      ])
    }
    if (block.blockType === 'notice') {
      return [`### ${block.title}`, [block.eyebrow, block.body].map(oneLine).filter(Boolean).join('. '), '']
    }
    if (block.blockType === 'accordion') {
      return (block.items || []).flatMap((item) => [`### ${item.title}`, oneLine(item.body), ''])
    }
    return []
  })
}

// Resume du site en Markdown pour les assistants IA (https://llmstxt.org).
export async function GET() {
  const [settings, stages, issues, tarifs] = await Promise.all([
    getSiteSettings(),
    getPublicStages(40),
    listPublishedSeasonalIssues(12),
    getPageBySlug('tarifs'),
  ])

  const updated = [tarifs?.updatedAt, ...stages.map((stage) => stage.updatedAt), ...issues.map((issue) => issue.updatedAt)]
    .filter(Boolean)
    .sort()
    .at(-1)

  const lines = [
    '# Charousse',
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    '- Adresse : Gîte Charousse, 106 chemin du Savelat, 26400 Gigors-et-Lozeron, France',
    '- Coordonnées GPS : 44.799782, 5.100927',
    '- Capacité d’accueil : 15 personnes au plus. Linge de lit fourni, Internet gratuit, salles de pratique, jardin.',
    '- Accès : par la D731, 13 km en remontant la vallée de la Sye depuis Aouste-sur-Sye, près de Crest. Trains et bus (lignes 25 et 28) de Valence à Crest, puis navette Crest / Charousse sur demande (10 € l’aller simple).',
    `- Contact : ${settings.email}`,
    '- Le lieu est porté par l’association Charousse Terre d’Avenir.',
    '- Les stages sont proposés par des organisateurs extérieurs. Leurs coordonnées figurent sur la page de chaque stage.',
    '',
    '## Pages',
    '',
    link('Présentation', '/presentation', 'le lieu et son esprit'),
    link('Calendrier', '/calendrier', 'tous les stages et séjours à venir'),
    link('Tarifs', '/tarifs', 'séjours de groupe, séjours individuels, retraites'),
    link('Plan d’accès', '/plan', 'venir en voiture, en train, en bus ou en taxi'),
    link('Vallée de Sye et Gervanne', '/vallee'),
    link('Au fil des saisons', '/rubrique', 'les nouvelles de Charousse'),
    link('Liens', '/liens', 'partenaires et voisins dans la vallée'),
    link('Adhésion', '/adhesion', 'adhérer à l’association, à prix libre'),
    link('Contact', '/contact'),
    '',
    ...(tarifs ? ['## Tarifs et informations pratiques', '', ...tariffs(tarifs.blocks)] : []),
    '## Prochains stages',
    '',
    ...stages.map((stage) =>
      link(
        stage.title,
        `/stages/${stage.slug}`,
        [
          stageDates(stage.startDate, stage.endDate),
          formatStageHours(stage),
          stage.organizer?.name && `proposé par ${stage.organizer.name}`,
          typeof stage.price === 'number' && `${stage.price} €`,
          stage.status === 'full' && 'complet',
          oneLine(stage.summary),
        ]
          .filter(Boolean)
          .join(', '),
      ),
    ),
    '',
    ...(issues.length
      ? ['## Au fil des saisons', '', ...issues.map((issue) => link(issue.title, `/rubrique/${issue.slug}`, oneLine(issue.excerpt))), '']
      : []),
    `Dernière mise à jour : ${updated?.slice(0, 10) || 'inconnue'}`,
    '',
  ]

  return new Response(lines.join('\n'), {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
