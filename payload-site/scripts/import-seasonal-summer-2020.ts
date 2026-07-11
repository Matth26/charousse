/**
 * Recrée dans Payload la dernière rubrique saisonnière historique (été 2020)
 * à partir de l'ancien email Brevo fourni. Les images sont volontairement
 * laissées à l'éditeur : le document est enregistré comme brouillon.
 *
 * Usage :
 *   pnpm payload run scripts/import-seasonal-summer-2020.ts
 */
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { getPayload } from 'payload'

import config from '@payload-config'

const slug = 'rubrique-saisonniere-estivale-2020'

async function run() {
  const payload = await getPayload({ config })
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const richText = (markdown: string) => convertMarkdownToLexical({ editorConfig, markdown: markdown.trim() })

  const blocks = [
    {
      blockType: 'textSection' as const,
      content: richText(`
Chères Amies ou Amis de « Charousse Terre d'Avenir »,

Après ces 10 mois d'éclosion associative, inspirations et touches frappées sur clavier afin de tenter d’évoquer certains parfums de l'été et mon regard porté aux accueils.
      `),
    },
    {
      blockType: 'textSection' as const,
      content: richText(`
## Venez donc retrouver…

Le doux luxe nature, le repos et les élans neufs, en cette fin de vallon aux portes du Vercors, tant pour vos corps qu'en pause de votre esprit…

Consultez donc le site [charousse.fr](https://charousse.fr).

Un mail d'échange à [accueil.charousse@gmail.com](mailto:accueil.charousse@gmail.com) — le téléphone restant plus aléatoire — et venez, ou projetez demain !
      `),
    },
    {
      blockType: 'callToAction' as const,
      label: 'Voir notre calendrier',
      url: '/calendrier',
      variant: 'primary' as const,
    },
    { blockType: 'divider' as const },
    {
      blockType: 'textSection' as const,
      content: richText(`
## Juin

Le jeudi 18 juin, chants Kirtans à 18 heures. Un cercle animé par notre amie voisine Géraldine.

Les deux derniers week-ends et semaines de juin sont ouverts à toutes et tous. Entraides et découvertes…
      `),
    },
    {
      blockType: 'textSection' as const,
      content: richText(`
## Juillet

Juillet ouvre les stages avec une retraite en yoga proposée par Federica.

Puis Rocio poursuit avec les pratiques du Zhineng Qigong, suivie par Renée Findris en cette mi-juillet.

Des chants partagés avec Aline et Michel la troisième semaine de juillet. La dernière semaine du mois reste disponible.
      `),
    },
    {
      blockType: 'textSection' as const,
      content: richText(`
## Août

Puis Natalie sera avec nous dès le 3 août avec « corps en voix ».

Du yoga revisité par l'esprit zen avec Lila, à laquelle succède notre classique retraite védique, mi-silencieuse, mi-chantée à la mi-août !

Le week-end du 22-23 août est disponible aux propositions de stage ou séjour.
      `),
    },
    {
      blockType: 'textSection' as const,
      content: richText(`
## Septembre alors s’avancera…

Avec une rubrique pré-automnale filmée, je l’espère ; … merci Estelle !

Pour l’équipe « Charousse Terre d’Avenir »,

Michel
      `),
    },
    {
      blockType: 'callToAction' as const,
      label: 'Voir notre site',
      url: '/',
      variant: 'secondary' as const,
    },
  ]

  const data = {
    blocks,
    emailPreviewText: "Quelques parfums de l’été à Charousse et le calendrier des accueils de juin à août.",
    emailSubject: 'Rubrique saisonnière estivale de Charousse',
    emailWebLinkLabel: 'Lire cette rubrique sur le site',
    excerpt:
      "Inspirations et touches frappées sur clavier afin d’évoquer quelques parfums de l’été et les accueils à Charousse.",
    publicationDate: '2020-06-01T00:00:00.000Z',
    season: 'ete' as const,
    slug,
    title: 'Rubrique saisonnière estivale',
    year: 2020,
  }

  const existing = await payload.find({
    collection: 'seasonal-issues',
    draft: true,
    limit: 1,
    where: { slug: { equals: slug } },
  })

  const issue = existing.docs[0]
    ? await payload.update({
        collection: 'seasonal-issues',
        data,
        draft: true,
        id: existing.docs[0].id,
      })
    : await payload.create({
        collection: 'seasonal-issues',
        data,
        draft: true,
      })

  payload.logger.info(
    `Rubrique été 2020 ${existing.docs[0] ? 'mise à jour' : 'créée'} en brouillon (ID ${issue.id}). Ajoutez l’image principale et les photos avant publication.`,
  )
}

await run()
