import type { Page } from '@/payload-types'

type TariffsPageData = Pick<Page, 'blocks' | 'slug' | 'title'>

export function getDefaultTariffsPage(): TariffsPageData {
  return {
    title: 'Tarifs',
    slug: 'tarifs',
    blocks: [
      {
        blockType: 'pricingGrid',
        heading: 'Les façons de séjourner à Charousse',
        cards: [
          {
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
            title: 'Séjour individuel en chambre d’hôtes',
            featured: false,
            items: [
              { label: 'Nuitée', price: '28 €' },
              {
                label: 'Journée sur place',
                price: '25 €',
                detail: 'Déjeuner, boissons et salle de pratique, hors chauffage.',
              },
              { label: 'Repas', price: '20 €' },
              { label: 'Petit-déjeuner', price: '10 €' },
            ],
          },
          {
            title: 'Retraite Yogi',
            featured: false,
            items: [
              {
                label: 'À la journée',
                price: '70 €',
                detail:
                  'Un temps de retraite au calme, nourri par le rythme de la maison et la pratique.',
              },
              {
                label: 'Du lundi midi au vendredi à 14 h',
                price: '280 €',
              },
            ],
          },
        ],
      },
      {
        blockType: 'notice',
        eyebrow: 'D’octobre à fin mai, selon les températures',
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
            body: 'La maison accueille quinze personnes au plus.\n\nTout est fourni, à l’exception des serviettes de toilette.\n\nInternet est disponible gratuitement. Le réseau téléphonique est accessible principalement aux abords de la maison.\n\nUne machine à laver et un sèche-linge sont disponibles contre une participation de 5 €.',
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
