import type { Page } from '@/payload-types'

type TariffsPageData = Pick<Page, 'blocks' | 'slug' | 'title'>

export function getDefaultTariffsPage(): TariffsPageData {
  return {
    title: 'Tarifs',
    slug: 'tarifs-2',
    blocks: [
      {
        blockType: 'pricingGrid',
        heading: 'Choisir sa formule',
        intro:
          'Pour une retraite individuelle, un séjour en groupe ou une venue à la carte, choisissez la formule qui correspond le mieux à votre manière de vivre Charousse.',
        cards: [
          {
            eyebrow: 'Retraite accompagnée',
            title: 'Retraite Yogi individuelle',
            price: '70 €',
            unit: 'par jour',
            secondaryPrice: '280 €',
            secondaryLabel: 'du lundi midi au vendredi à 14 h',
            description:
              'Un temps de retraite au calme, nourri par le rythme de la maison et la pratique.',
            featured: true,
            items: [],
          },
          {
            eyebrow: 'Venir ensemble',
            title: 'Séjour de groupe',
            featured: false,
            items: [
              {
                label: 'Formule Yogi',
                price: '63 € / jour / personne',
                detail: 'Déjeuner, dîner et nuitée.',
              },
              {
                label: 'Pension complète',
                price: '74 € / jour / personne',
                detail: 'Petit-déjeuner, déjeuner, dîner et nuitée.',
              },
            ],
          },
          {
            eyebrow: 'Composer son séjour',
            title: 'À la carte',
            featured: false,
            items: [
              { label: 'Nuitée', price: '28 €' },
              {
                label: 'Journée sur place',
                price: '25 € / personne',
                detail: 'Déjeuner, boissons et salle de pratique, hors chauffage.',
              },
              { label: 'Repas', price: '20 €' },
              { label: 'Petit-déjeuner', price: '10 €' },
              { label: 'Machine à laver', price: '5 €' },
            ],
          },
        ],
      },
      {
        blockType: 'notice',
        eyebrow: 'D’octobre à fin mai',
        title: 'Participation au chauffage',
        body: 'Une participation de 50 € par jour est demandée pour le chauffage de la maison.',
        tone: 'soft',
      },
      {
        blockType: 'accordion',
        heading: 'Informations pratiques',
        items: [
          {
            title: 'Transport et accès',
            body: 'Charousse se situe dans la vallée de la Sye, sur les contreforts du Vercors. Retrouvez les indications détaillées pour préparer votre arrivée.',
            linkLabel: 'Voir le plan d’accès',
            linkUrl: '/plan',
          },
          {
            title: 'Literie et équipements',
            body: 'Nous fournissons le drap-housse, le drap plat, la taie d’oreiller et la couette.\n\nUne machine à laver de 5 kg est disponible contre une participation de 5 €. Internet est mis à disposition gratuitement. Le réseau téléphonique est accessible principalement aux abords de la maison.',
          },
          {
            title: 'Organiser un stage',
            body: 'Les organisatrices et organisateurs peuvent choisir la formule adaptée au groupe et construire avec nous le rythme du séjour. Contactez-nous pour préciser les dates, les besoins et les espaces nécessaires.',
          },
          {
            title: 'Salles et vie sur place',
            body: 'La maison offre des espaces de pratique, de repas et de repos pensés pour accueillir les temps collectifs comme les moments de retrait.',
          },
        ],
      },
      {
        blockType: 'notice',
        title: 'Conditions de réservation',
        body: 'La réservation devient effective à réception de 30 % d’arrhes. Les arrhes représentent un engagement ferme et ne sont pas remboursées en cas d’annulation.',
        tone: 'important',
      },
      {
        blockType: 'pageCta',
        title: 'Préparer votre séjour',
        body: 'Consultez les prochaines dates ou écrivez-nous pour imaginer votre venue à Charousse.',
        primaryLabel: 'Voir le calendrier',
        primaryUrl: '/calendrier',
        secondaryLabel: 'Nous écrire',
        secondaryUrl: 'mailto:accueil.charousse@gmail.com',
      },
    ],
  }
}
